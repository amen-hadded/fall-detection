"""Entraîne un petit CNN compatible avec detect.py.

Le dossier des images doit contenir deux sous-dossiers : `chute` et `normale`.
python train.py dossier_images --output fall_model.keras
"""
import argparse

import tensorflow as tf
from tensorflow.keras import layers

SIZE = (128, 128)


def build_model():
    # detect.py envoie des pixels entre 0 et 1, dans l'ordre BGR d'OpenCV.
    return tf.keras.Sequential([
        layers.Input((*SIZE, 3)),
        *[layer for filters in (16, 32, 64) for layer in (
            layers.Conv2D(filters, 3, activation="relu", padding="same"),
            layers.MaxPooling2D(),
        )],
        layers.GlobalAveragePooling2D(),
        layers.Dropout(0.3),
        layers.Dense(1, activation="sigmoid"),
    ])


def load(folder, subset, batch=32):
    data = tf.keras.utils.image_dataset_from_directory(
        folder, validation_split=0.2, subset=subset, seed=0, image_size=SIZE,
        batch_size=batch, label_mode="binary", class_names=["chute", "normale"],
    )
    return data.map(lambda x, y: (x[..., ::-1] / 255.0, y))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("images")
    parser.add_argument("--output", default="fall_model.keras")
    parser.add_argument("--epochs", type=int, default=20)
    args = parser.parse_args()

    model = build_model()
    model.compile("adam", "binary_crossentropy", metrics=["accuracy"])
    model.fit(
        load(args.images, "training"), validation_data=load(args.images, "validation"), epochs=args.epochs,
        callbacks=[tf.keras.callbacks.EarlyStopping(patience=4, restore_best_weights=True)],
    )
    model.save(args.output)


if __name__ == "__main__":
    main()
