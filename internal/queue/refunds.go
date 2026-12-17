package queue

func (it Item) CanRefund() bool {
	return it.Source != SourceDonation && it.RedemptionID != "" && it.RewardID != ""
}

const saveRefund = `INSERT INTO pending_refunds(redemption_id,reward_id,requester) VALUES(?,?,?) ON CONFLICT(redemption_id) DO NOTHING`

func (q *Queue) SaveRefund(it Item) error {
	_, err := q.db.Exec(saveRefund, it.RedemptionID, it.RewardID, it.Requester)
	return err
}
func (q *Queue) FinishRefund(id string) error {
	_, err := q.db.Exec(`DELETE FROM pending_refunds WHERE redemption_id=?`, id)
	return err
}

// PendingAction различает отмену и подтверждение проигранного заказа.
type PendingAction struct {
	Item
	Fulfill bool
}

func (q *Queue) SaveFulfillment(it Item) error {
	_, err := q.db.Exec(`INSERT INTO pending_refunds(redemption_id,reward_id,requester,fulfill) VALUES(?,?,?,1) ON CONFLICT(redemption_id) DO NOTHING`, it.RedemptionID, it.RewardID, it.Requester)
	return err
}
func (q *Queue) PendingRefunds() ([]PendingAction, error) {
	rows, err := q.db.Query(`SELECT redemption_id,reward_id,requester,fulfill FROM pending_refunds ORDER BY rowid`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var items []PendingAction
	for rows.Next() {
		it := PendingAction{Item: Item{Source: SourcePoints}}
		if err := rows.Scan(&it.RedemptionID, &it.RewardID, &it.Requester, &it.Fulfill); err != nil {
			return nil, err
		}
		items = append(items, it)
	}
	return items, rows.Err()
}
