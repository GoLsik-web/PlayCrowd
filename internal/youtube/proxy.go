package youtube

import (
	"net"
	"strconv"
	"strings"
)

func localHTTPSProxy(setting string) string {
	addr := strings.TrimSpace(setting)
	if strings.Contains(addr, "=") {
		addr = ""
		for _, item := range strings.Split(setting, ";") {
			k, v, ok := strings.Cut(strings.TrimSpace(item), "=")
			if ok && strings.EqualFold(k, "https") {
				addr = strings.TrimSpace(v)
				break
			}
		}
	}
	addr = strings.TrimPrefix(addr, "http://")
	host, port, err := net.SplitHostPort(addr)
	if err != nil || !(net.ParseIP(host).IsLoopback() || strings.EqualFold(host, "localhost")) {
		return ""
	}
	n, err := strconv.ParseUint(port, 10, 16)
	if err != nil || n == 0 {
		return ""
	}
	return "http://" + net.JoinHostPort(host, port)
}
