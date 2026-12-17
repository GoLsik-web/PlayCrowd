package server

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"

	"songrequest/internal/config"
	"songrequest/internal/queue"
)

func TestConcurrentAdmission(t *testing.T) {
	for _, duplicate := range []bool{false, true} {
		t.Run(fmt.Sprint("sameURI=", duplicate), func(t *testing.T) {
			s, _ := newTestServer(t, func(c *config.Config) { c.MaxPerUser = 1 }, noContent)
			start := make(chan struct{})
			var wg sync.WaitGroup
			for i := 0; i < 8; i++ {
				it := sampleItem("same", fmt.Sprintf("track%d", i), 180000)
				if duplicate {
					it.Requester = fmt.Sprintf("viewer%d", i)
					it.URI = "spotify:track:same"
				}
				wg.Add(1)
				go func() { defer wg.Done(); <-start; s.enqueue(context.Background(), it) }()
			}
			close(start)
			wg.Wait()
			if n, err := s.queue.Len(); err != nil || n != 1 {
				t.Fatalf("queue length %d, err %v", n, err)
			}
		})
	}
}

func TestClearRefundRecovery(t *testing.T) {
	for _, status := range []string{"CANCELED", "UNFULFILLED", "FULFILLED"} {
		t.Run(status, func(t *testing.T) {
			s, calls := newTestServer(t, nil, func(w http.ResponseWriter, r *http.Request) {
				if r.Method == "GET" && strings.HasSuffix(r.URL.Path, "/redemptions") {
					writeTestJSON(w, map[string]any{"data": []any{map[string]string{"id": "redemption-song", "status": status}}})
					return
				}
				noContent(w, r)
			})
			pts := sampleItem("viewer", "song", 180000)
			don := sampleItem("donor", "gift", 120000)
			don.Source = queue.SourceDonation
			don.RedemptionID = ""
			don.RewardID = ""
			for _, it := range []queue.Item{pts, don} {
				if _, err := s.queue.Add(it, false); err != nil {
					t.Fatal(err)
				}
			}
			w := httptest.NewRecorder()
			s.handleQueueClear(w, httptest.NewRequest("POST", "/api/queue/clear?refund=1", nil))
			var got clearResult
			if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil || got.OK || got.Pending != 1 || got.WithoutRefund != 1 || got.Removed != 2 || got.Warning == "" {
				t.Fatalf("clear: %s", w.Body)
			}
			s.queue = queue.New(s.db.SQL())
			if pending, err := s.queue.PendingRefunds(); err != nil || len(pending) != 1 {
				t.Fatalf("pending: %v %v", pending, err)
			}
			if n, err := s.queue.Len(); err != nil || n != 0 {
				t.Fatalf("queue: %d %v", n, err)
			}
			if _, err := s.twitch.CheckAccount(context.Background()); err != nil {
				t.Fatal(err)
			}
			for i := 0; i < 2; i++ {
				if !s.resumeRefunds(context.Background(), []string{pts.RewardID}) {
					t.Fatal("resume")
				}
			}
			if pending, err := s.queue.PendingRefunds(); err != nil || len(pending) != 0 {
				t.Fatalf("pending after recovery: %v %v", pending, err)
			}
			want := 0
			if status == "UNFULFILLED" {
				want = 1
			}
			if n := refunds(*calls); n != want {
				t.Fatalf("refunds: %d, want %d", n, want)
			}
		})
	}
}

func TestDonationRemovalNeverClaimsPoints(t *testing.T) {
	s, calls := newTestServer(t, nil, noContent)
	it := sampleItem("viewer", "gift", 180000)
	it.Source = queue.SourceDonation
	it.RedemptionID = ""
	it.RewardID = ""
	added, err := s.queue.Add(it, false)
	if err != nil {
		t.Fatal(err)
	}
	if err = s.removeFromQueue(context.Background(), added.ID, true, "actor"); err != nil {
		t.Fatal(err)
	}
	if msg := lastNoticeText(s); strings.Contains(msg, "вернул баллы") || refunds(*calls) != 0 {
		t.Fatalf("unexpected refund: %s", msg)
	}
}

func TestFulfillmentRecoveryAndPanel(t *testing.T) {
	requests := make(chan string, 2)
	s, _ := newTestServer(t, nil, func(w http.ResponseWriter, r *http.Request) {
		if strings.HasSuffix(r.URL.Path, "/redemptions") {
			if r.Method == http.MethodGet {
				writeTestJSON(w, map[string]any{"data": []any{map[string]string{"id": "redemption-song", "status": "UNFULFILLED"}}})
				return
			}
			var body struct {
				Status string `json:"status"`
			}
			if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
				t.Error(err)
			}
			requests <- body.Status
		}
		noContent(w, r)
	})
	it := sampleItem("viewer", "song", 180000)
	if err := s.queue.SaveFulfillment(it); err != nil {
		t.Fatal(err)
	}
	w := httptest.NewRecorder()
	s.handlePendingActions(w, httptest.NewRequest("GET", "/api/queue/pending", nil))
	if strings.Contains(w.Body.String(), it.RedemptionID) || !strings.Contains(w.Body.String(), `"fulfill":true`) {
		t.Fatalf("pending: %s", w.Body)
	}
	if _, err := s.twitch.CheckAccount(context.Background()); err != nil {
		t.Fatal(err)
	}
	for i := 0; i < 2; i++ {
		if !s.resumeRefunds(context.Background(), []string{it.RewardID}) {
			t.Fatal("resume")
		}
	}
	if len(requests) != 1 || <-requests != "FULFILLED" {
		t.Fatal("expected one fulfillment")
	}
	if s.markSeen(it.RedemptionID) {
		t.Fatal("cleared order was eligible for replay")
	}
}
