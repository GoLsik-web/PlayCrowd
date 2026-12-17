![PlayCrowd](docs/playcrowd.svg)

**English** · [Русский](README.ru.md)

# Song requests for Twitch

Viewers spend channel points or send a donation with a song title. PlayCrowd queues the track, shows who requested it in OBS and resumes your Spotify playlist when the queue clears.

**[Download PlayCrowd RC8 for Windows](https://github.com/GoLsik-web/PlayCrowd/releases/download/0.64.0-rc.8/PlayCrowd-0.64.0-rc.8.zip)** · [Release notes](https://github.com/GoLsik-web/PlayCrowd/releases/tag/0.64.0-rc.8) · [Stable release](https://github.com/GoLsik-web/PlayCrowd/releases/latest)

RC8 is a preview for Windows 10 and 11. It keeps its own settings and queue. The stable 0.63.0 download still uses the original name, `songrequest`.

## Before your first stream

1. Unzip the download and run `PlayCrowd-RC8.exe`. Choose **Try a demo** to preview the queue and OBS overlay without signing in, playing audio or spending points.
2. Follow the prompts to connect Spotify and Twitch. Playback control requires Spotify Premium. To take requests for channel points, create a reward on your channel.
3. Copy the widget URL from the panel into an OBS Browser Source. Pick one of 25 styles in RC8 and check your stream audio separately.

## How requests work

| Viewer request | What PlayCrowd does |
| --- | --- |
| A title or link | Searches Spotify. Links from Spotify, YouTube, Yandex Music and VK are supported. |
| A song missing from Spotify | Searches YouTube automatically in new RC8 profiles. You can require approval or turn YouTube off. |
| A full playlist | Uses a separate reward and waits for you or a moderator to approve it. |
| A missing or blocked song requested with points | Returns the points to the viewer. |

Moderators can check the queue, skip a track, pause playback and change the volume from chat. Donation requests work with DonationAlerts, DonatePay and DonateX.

## If YouTube playback fails

Run the silent playback test in **YouTube** settings. If you see `YT-06`, check the bypass key in PlayCrowd and run the test again. Some networks allow search while blocking audio.

[Telegram support](https://t.me/songrequest_wrapped_bot?start=support) · [Report a bug](https://github.com/GoLsik-web/PlayCrowd/issues)

Before going live, check the rights to the music and lyrics and your source’s terms. A personal subscription alone does not grant broadcast rights. See [Spotify policy](https://developer.spotify.com/policy) and [Twitch guidance](https://help.twitch.tv/s/article/dmca-and-copyright-faqs).

<details>
<summary>Build from source</summary>

```powershell
go test ./...
go run .
.\build.ps1 -Version 0.64.0-dev -Flavor dev
```

The default build stores settings in `%APPDATA%\songrequest`. RC8 uses `%APPDATA%\songrequest-pc8` and port `9003`.

</details>
