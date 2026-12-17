//go:build !windows

package youtube

func isWindows() bool { return false }

func desktopProxy() string { return "" }
