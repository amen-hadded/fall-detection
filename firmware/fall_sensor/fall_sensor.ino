#include <WiFi.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <Adafruit_Sensor.h>
#include <Adafruit_MPU6050.h>
#include "secrets.h"  // copier secrets.example.h et le compléter

Adafruit_MPU6050 mpu;

// Définir les broches SDA et SCL
#define SDA_PIN 27
#define SCL_PIN 14

// Intervalle d'envoi en millisecondes
const unsigned long sendInterval = 200; // 200 ms pour une transmission 5 fois par seconde
unsigned long lastSendTime = 0;

void setup() {
  Serial.begin(115200);

  // Connexion au Wi-Fi
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connexion au Wi-Fi");

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 30) {  // Limiter à 30 tentatives
    delay(1000);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\nConnecté au Wi-Fi !");
    Serial.print("Adresse IP : ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\nErreur de connexion au Wi-Fi !");
    Serial.println("Assurez-vous que le SSID et le mot de passe sont corrects.");
    while (1);  // Arrêter l'exécution en cas d'échec
  }

  // Initialisation I2C et MPU6050
  Wire.begin(SDA_PIN, SCL_PIN);
  if (!mpu.begin(0x68, &Wire)) {
    Serial.println("Impossible de trouver un MPU6050. Vérifiez le câblage !");
    while (1) delay(10);
  }

  Serial.println("MPU6050 prêt !");
  mpu.setAccelerometerRange(MPU6050_RANGE_8_G);
  mpu.setGyroRange(MPU6050_RANGE_500_DEG);
  mpu.setFilterBandwidth(MPU6050_BAND_21_HZ);
}

void loop() {
  unsigned long currentTime = millis();

  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("Pas de connexion Wi-Fi. Tentative de reconnexion...");
    WiFi.reconnect();  // Tentative de reconnexion si la connexion est perdue
    delay(1000); // Petite pause pour éviter un spam excessif
    return;
  }

  if (currentTime - lastSendTime >= sendInterval) {
    lastSendTime = currentTime;

    sensors_event_t a, g, temp;

    // Lecture des données
    mpu.getEvent(&a, &g, &temp);

    // Construction des données au format CSV
    String csvData = String(a.acceleration.x) + "," + 
                     String(a.acceleration.y) + "," + 
                     String(a.acceleration.z) + "," + 
                     String(g.gyro.x) + "," + 
                     String(g.gyro.y) + "," + 
                     String(g.gyro.z) + "," + 
                     String(temp.temperature);

    // Envoyer les données au serveur
    HTTPClient http;
    http.begin(SERVER_URL); // Adresse du serveur
    http.addHeader("Content-Type", "text/plain");

    int httpResponseCode = http.POST(csvData);
    if (httpResponseCode > 0) {
      Serial.print("Réponse du serveur : ");
      Serial.println(httpResponseCode);
    } else {
      Serial.print("Erreur lors de l'envoi : ");
      Serial.println(http.errorToString(httpResponseCode).c_str());
    }

    http.end();
  }
}
