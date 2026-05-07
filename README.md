# Vinyl Now Playing

Current app version: `0.6.7`

A local-first Now Playing dashboard for a vinyl/listening setup. It listens to a USB audio input, identifies the current track, shows album art, displays lyrics from LRCLIB, and renders live stereo-style VU meters plus a thin LED waveform. It is designed to run as a fullscreen kiosk on a Raspberry Pi, with Mac support for development and testing.

## Features

- Shazam-style track recognition with `shazamio`
- Album art and track metadata from the recognition result
- Manual album override with MusicBrainz track lookup and Cover Art Archive artwork
- Lyrics lookup from LRCLIB, including synced lyrics when available
- Phone-friendly control page for lyric offset, manual track override, and plain lyric scrolling
- Live VU meters and waveform from the capture input
- Automatic idle behavior: only scans when music is detected and clears Now Playing after silence
- Raspberry Pi systemd services and Chromium kiosk setup
- Mac CoreAudio helper scripts for local development

## Project Layout

```text
web/       TV dashboard and phone control UI
tools/     Python server, recognition scripts, audio capture helpers
deploy/    Raspberry Pi systemd/kiosk templates and setup notes
state/     Runtime state, ignored by git
captures/  Temporary audio samples, ignored by git
```

## Requirements

### Shared

- Python 3.9+
- `shazamio` from `requirements.txt`
- Optional: `numpy` from `requirements-spectrum.txt` for Spectrum mode only

### Raspberry Pi

- Raspberry Pi OS or Debian-based Pi image
- USB audio capture device
- `alsa-utils`
- Chromium, X11, Openbox, and `unclutter` for kiosk mode

### Mac Development

- macOS with Swift available from Xcode command line tools
- A CoreAudio-compatible input device

## Quick Start: Mac Development

Create a virtual environment and install Python dependencies:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install --upgrade pip
.venv/bin/python -m pip install -r requirements.txt
```

List CoreAudio input devices:

```sh
swift -module-cache-path .swift-cache tools/audio_probe.swift
```

Run the dashboard using the default Mac/CoreAudio backend:

```sh
.venv/bin/python tools/now_playing_server.py
```

Open the TV dashboard:

```text
http://127.0.0.1:8765
```

Open the control page:

```text
http://127.0.0.1:8765/control
```

If your input device is not named `USB PnP Audio Device`, pass a device name substring:

```sh
.venv/bin/python tools/now_playing_server.py --device "Your Input Device Name"
```

## Quick Start: Raspberry Pi

See [deploy/PI_SETUP.md](deploy/PI_SETUP.md) for the full Pi setup, including package installs, ALSA testing, systemd services, and Chromium kiosk boot.

The current recommended ALSA command is:

```sh
.venv/bin/python tools/now_playing_server.py \
  --host 0.0.0.0 \
  --audio-backend alsa \
  --alsa-device dsnoop:CARD=Device,DEV=0 \
  --alsa-rate 48000 \
  --level-window 0.25
```

`dsnoop` is recommended because the live meter and recognition recorder both need to read the USB input. Direct `hw`/`plughw` devices may fail with `audio open error: Device or resource busy`.


## Audio Capture Notes

You will probably need to tweak the audio capture settings for your own hardware. The included Raspberry Pi service is configured for one tested USB capture device that appears as:

```text
dsnoop:CARD=Device,DEV=0
48000 Hz
2 channels
```

Other USB interfaces may use a different ALSA name, sample rate, or channel count. Start by running these on the Pi:

```sh
arecord -l
arecord -L
```

Then test a short recording with the device name that matches your hardware:

```sh
arecord -D dsnoop:CARD=Device,DEV=0 -f S16_LE -c 2 -r 48000 -d 5 -t wav captures/pi-test.wav
aplay captures/pi-test.wav
```

If your capture device is mono, uses 44100 Hz, or has a different ALSA name, update the `--alsa-device`, `--alsa-rate`, and `--alsa-channels` flags in your manual command or in `deploy/vinyl-now-playing.service`.

## Optional Spectrum Analyzer

The settings page can switch the TV display between VU meters, blue VU meters, thin bars, oscilloscope, and an FFT spectrum analyzer. Spectrum mode is optional and disabled by default. In the other modes, the ALSA meter helper does not compute FFT bands or import NumPy.

To enable Spectrum mode on Linux/Raspberry Pi hardware, install the optional dependency:

```sh
.venv/bin/python -m pip install -r requirements-spectrum.txt
```

Then switch **Visualizer** to **Spectrum** on the settings page. This is better suited to faster hardware than a Raspberry Pi 3.

## External Metadata Sources

The dashboard uses several public web services:

- `shazamio` for audio recognition
- LRCLIB for synced/plain lyrics
- MusicBrainz for manual album track lookup
- Cover Art Archive for manual album artwork

These services do not require API keys for the current dashboard flow. If a service is slow or unavailable, the dashboard should keep running and show the best metadata it already has.

## Controls

The TV dashboard is intended to be passive. Use the control page from a phone or another browser:

```text
http://<pi-ip-address>:8765/control
```

The control page is for live listening actions:

- trigger a scan
- adjust lyric offset in 0.5 second steps
- save the default lyric offset
- scroll plain lyrics
- manually override artist/album/track when recognition is wrong or unavailable, including MusicBrainz album lookup for track lists and cover art

Use the settings page for setup and tuning controls:

```text
http://<pi-ip-address>:8765/settings
```

The settings page can:

- choose one TV visualizer: VU, Blue VU, Spectrum, Bars, or Scope
- save scan timing and silence-gap settings for experimentation

## Manual Override Behavior

Manual override is meant for records that recognition gets wrong or cannot find. Enter an artist and album on the control page, choose **Lookup Album**, then select the track that is currently playing. The TV updates to the selected track immediately, and LRCLIB lyrics load in the background when available.

While manual override is active:

- automatic recognition scans pause
- the VU/waveform display keeps running
- changing the selected track updates the TV immediately
- synced lyrics can still auto-advance to the next queued track
- **Clear Override** empties the manual form and blanks the TV Now Playing state

## Recognition and Lyrics

The main recognition path uses `shazamio` and does not require an API key. LRCLIB, MusicBrainz, and Cover Art Archive lookups also do not require API keys.

This project is intended for personal/local experimentation and is not affiliated with, endorsed by, or supported by Shazam or Apple. The `shazamio` recognition path is unofficial; if you need a supported commercial or production integration, use Apple's ShazamKit instead and review Apple's terms for your use case.

An older optional AcoustID helper remains in `tools/identify_acoustid.py` for experimentation. It requires `fpcalc` and an `ACOUSTID_API_KEY` environment variable, but it is not used by the dashboard server.

## Runtime Files

The app writes runtime state and temporary captures under:

```text
state/
captures/
```

These are ignored by git. Do not commit captured audio samples unless you intentionally add a small fixture and have the rights to share it.

## Notes

This project is tuned for a Raspberry Pi 3 class device, so the UI intentionally uses modest update rates. Faster Pis can support richer animation if desired.
