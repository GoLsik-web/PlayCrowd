package youtube

import "golang.org/x/sys/windows/registry"

// Используем только явно включённый локальный прокси Windows.
func desktopProxy() string {
	k, err := registry.OpenKey(registry.CURRENT_USER, `Software\Microsoft\Windows\CurrentVersion\Internet Settings`, registry.QUERY_VALUE)
	if err != nil {
		return ""
	}
	defer k.Close()
	on, _, err := k.GetIntegerValue("ProxyEnable")
	if err != nil || on != 1 {
		return ""
	}
	value, _, _ := k.GetStringValue("ProxyServer")
	return localHTTPSProxy(value)
}
