# Fall detection

Detects falls with a wearable sensor and a camera, and alerts a web dashboard at once. Mini-project by **Rane Belfayez and Amen Allah Hadded** at ISET'Com (2024-2025), supervised by Sejir Khoujet Elkhil.

![Dashboard with a live alert](docs/dashboard.jpg)

## How it works

**The band.** An ESP32 reads an MPU6050 sensor and sends acceleration, rotation and temperature over Wi-Fi every 200 ms. The server raises an alert when the acceleration reaches 20 m/s², about twice gravity.

![The band and its wiring](docs/bracelet.png)

**The camera.** A neural network labels each webcam frame. A fall is reported only if it lasts 5 seconds.

![Camera steps](docs/pipeline.png)

After an alert, each detector waits 30 seconds before the next one.

**The dashboard.** Live alerts, fall history with CSV export, acceleration curves, and the people being monitored.

![Details of a fall](docs/fall.jpg)

## What is original

| Part | State |
|---|---|
| `firmware/` | Original code; the Wi-Fi password moved to a separate file |
| `camera/detect.py` | Rewritten from the project report, with the same rules |
| `camera/train.py` | New: the original model and its images are not included |
| `server/`, `dashboard/` | Rebuilt in 2026 from the report, because the first version was lost |

The 20 m/s² threshold belongs to the rebuilt version and was not tested on real falls. This is a student project, not a medical device.

## Try it without hardware

You need Node.js 20 or later.

```bash
cd server && npm install && npm run demo
cd dashboard && npm install && npm start      # in a second terminal
```

Open http://localhost:4200, then simulate a shock:

```bash
curl -X POST -H "Content-Type: text/plain" -d "3.6,16.8,13.5,1,2,3,22.4" http://localhost:3001/data
```

## Run the full system

1. **Server.** Start MongoDB, then `npm start` in `server/`. Add a person in the dashboard, copy the `id` shown at http://localhost:3001/people, and restart with `PERSON_ID` set to it.
2. **Band.** In `firmware/fall_sensor/`, copy `secrets.example.h` to `secrets.h`, fill it in and upload the sketch.
3. **Camera.** Train a model on a folder with `chute` (fall) and `normale` (normal) subfolders, then start the detection.

```bash
cd camera
pip install -r requirements.txt
python train.py images --output fall_model.keras
python detect.py --model fall_model.keras --person ID
```

The server has no sign-in and stores health information. Keep it on a private network.

## Tests

```bash
cd server && npm test
cd camera && pip install pytest && pytest
```

Set `TEST_MONGO_URL` to run the server tests on MongoDB too, in a temporary database.
