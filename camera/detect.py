"""Détecte les chutes avec la webcam et les envoie au serveur.

python detect.py --model last_fall_detection_model.h5 --person ID
"""
import argparse
import json
import time
import urllib.request

import cv2
import numpy as np
from tensorflow.keras.models import load_model

from detection import FallConfirmer

SIZE = (128, 128)


def preprocess(frame):
    frame = cv2.GaussianBlur(frame, (5, 5), 0)
    return np.expand_dims(cv2.resize(frame, SIZE) / 255.0, axis=0)


def send_fall(server, person):
    request = urllib.request.Request(
        f"{server}/falls",
        data=json.dumps({"person_id": person}).encode(),
        headers={"Content-Type": "application/json"},
    )
    try:
        urllib.request.urlopen(request, timeout=5).close()
        print("Chute confirmée et envoyée.")
    except OSError as error:
        print(f"Chute confirmée, mais le serveur ne répond pas : {error}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", required=True)
    parser.add_argument("--person", default="")
    parser.add_argument("--server", default="http://localhost:3001")
    parser.add_argument("--camera", type=int, default=0)
    args = parser.parse_args()

    model = load_model(args.model)
    capture = cv2.VideoCapture(args.camera)
    if not capture.isOpened():
        raise SystemExit("Impossible d'ouvrir la caméra.")

    confirmer = FallConfirmer()
    start, frames = time.monotonic(), 0
    while True:
        ok, frame = capture.read()
        if not ok:
            break
        # Le modèle donne la probabilité d'une situation normale.
        normal = float(model.predict(preprocess(frame), verbose=0)[0][0])
        is_fall = normal < 0.5
        now = time.monotonic()
        if confirmer.update(is_fall, now):
            send_fall(args.server, args.person)

        frames += 1
        color = (0, 0, 255) if is_fall else (0, 255, 0)
        label = "Chute" if is_fall else "Normale"
        cv2.putText(frame, f"{label} ({normal:.2f})", (10, 60), cv2.FONT_HERSHEY_SIMPLEX, 1, color, 2)
        cv2.putText(frame, f"FPS: {frames / (now - start):.1f}", (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2)
        cv2.imshow("Detection de chute (q pour quitter)", frame)
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break
    capture.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    main()
