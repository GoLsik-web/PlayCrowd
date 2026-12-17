package config

import "testing"

func TestPanelLayers(t *testing.T) {
	w := DefaultWidget()
	w.Media.Layers = map[string]PanelLayer{
		"ios_glass.back":  {Bg: "fx:rain", Color: "#334455", Dim: 96, Transform: MediaT{X: 27}},
		"ios_glass.front": {Bg: "fx:snow", Blur: 40, Hidden: true},
		"unknown.front":   {Bg: "fx:rain"},
		"efir.overlay":    {Bg: "bad-file"},
	}
	w.Normalize()
	if len(w.Media.Layers) != 3 || w.Media.Layers["efir.overlay"].Bg != "" {
		t.Fatal("unrecognized panel or reference accepted")
	}
	if back, front := w.Media.Layers["ios_glass.back"], w.Media.Layers["ios_glass.front"]; back.Color != "#334455" || back.Bg != "fx:rain" || back.Dim != 90 || back.Transform.X != 27 || front.Bg != "fx:snow" || front.Blur != 20 || !front.Hidden {
		t.Fatal(back, front)
	}
	base := Config{Widget: w}
	copy := base.Clone()
	delete(copy.Widget.Media.Layers, "ios_glass.front")
	if len(base.Widget.Media.Layers) != 3 {
		t.Fatal("layer map shared across snapshots")
	}
	result, err := MergeJSON(base, []byte(`{"widget":{"media":{"layers":{"ios_glass.front":{"bg":"fx:ink"}}}}}`))
	if err != nil || len(result.Widget.Media.Layers) != 1 || result.Widget.Media.Layers["ios_glass.front"].Bg != "fx:ink" {
		t.Fatal("partial replacement", err)
	}
}
