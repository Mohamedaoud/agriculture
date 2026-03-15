#include <PubSubClient.h>
#include <WiFi.h>
#include <LiquidCrystal_I2C.h>
#include <Wire.h>
//#include <WebServer.h>
const int pot = 33;
const int pot_PH = 32;
static char strpot[10] = {0};
static char strpot1[10] = {0};
static char strpot2[10] = {0};
const int ledPin = 2;
char clientId[50];
const int Buzzer=4;
#define LCD_ADDR 0x27  // Remplacez 0x27 par l'adresse I2C réelle de votre écran LCD
LiquidCrystal_I2C lcd(LCD_ADDR, 16, 2);
//WebServer server(80);
//1-declarer le topic
#define TOPIC_PUBLISH_POT "topic_sensor_eau"
#define TOPIC_PUBLISH_POT1 "topic_sensor_PH"

//2-configuration du point d accés
const char* ssid = "imen";
const char* password = "imen12345";

//3-configuration du broker EMQX PORT 1883
const char* mqttServer = "91.121.93.94";
int port = 1883;

//4-configuration d un clien mqtt (publisher)
WiFiClient espClient;
PubSubClient client(espClient);
unsigned long publishUpdate;
#define PUBLISH_DELAY 2000  //envoi chaque 2s
void setup() {
  Serial.begin(115200);
  pinMode(pot, INPUT);
  pinMode( pot_PH,INPUT);
  pinMode(ledPin, OUTPUT);
    pinMode(Buzzer, OUTPUT);
     Wire.begin();
 
  lcd.begin(16, 2);
  lcd.backlight();
  lcd.setCursor(0,0);
  
  lcd.print("eau");
  
   // 5-initialisation du wifi
  initWiFi();

  // 6-initialisation du broker mqtt
  initMQTT();
}

void initWiFi(void)
{
  delay(10);
  Serial.println("------cnx WI-FI------");
  Serial.print("Cnx ready: ");
  Serial.println(ssid);
  Serial.println("ok");
//reconnection en cas de perte de connexion
  reconnectWiFi();
}

void initMQTT(void)
{
  client.setServer(mqttServer, port); 
 
}

//en cas de probleme de connexion 
void reconnectMQTT() {
  while (!client.connected()) {
    Serial.print("Attempting MQTT connection...");
    long r = random(1000);
    sprintf(clientId, "clientId-%ld", r);
    if (client.connect(clientId)) {
      Serial.print(clientId);
      Serial.println(" connected");
      //client.subscribe("topicName/led");
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      Serial.println(" try again in 5 seconds");
      delay(5000);
    }
  }
}

//
void checkWiFIAndMQTT(void)
{
  if (!client.connected())
    reconnectMQTT(); 
    reconnectWiFi(); 
}

void reconnectWiFi(void)
{
  if (WiFi.status() == WL_CONNECTED)
    return;

  WiFi.begin(ssid, password); // Conecta na rede WI-FI

  while (WiFi.status() != WL_CONNECTED) {
    delay(100);
    Serial.print(".");
  }

  Serial.println();
  Serial.print("Cnx success ");
  Serial.print(ssid);
  Serial.println("IP adresse: ");
  Serial.println(WiFi.localIP());
}


void loop() {
  //lire la valeur du pot

int val=analogRead(pot);
  int v=map(val,0,4095,0,255);
  int val1=analogRead(pot_PH);
  int v1=map(val1,0,4095,0,255);
  
  Serial.println(v);

 
Serial.print(v);

lcd.clear();

lcd.setCursor(0,0);
lcd.print(v);
  
  if(v1>250)
  {  tone(Buzzer, 266, 450);
  delay(50);
  Serial.print(v1); 


  lcd.setCursor(0,1);
  lcd.print(v1);
  
    }
    else { noTone(Buzzer);
      lcd.setCursor(0,1);
  lcd.print(v1);}
  //si la valeur actuelle "millis" depasse  un delay de 2s"publishUpdate" on fait un update
if ((millis() - publishUpdate) >= PUBLISH_DELAY) {
 
    publishUpdate = millis();
    //verifier la connexion avant l envoie
    checkWiFIAndMQTT();
    // convertir la valeur de float en chaine 
    sprintf(strpot, "%d", v);
   
        sprintf(strpot1, "%d", v1);
          Serial.println(v);

    
  Serial.println(v);
 
Serial.print(v); 

lcd.setCursor(0,0);

  
  lcd.print(v);


  if(v1>250)
  {  tone(Buzzer, 266, 450);
  delay(50);
  Serial.print(v1); 


  lcd.setCursor(0,1);
  lcd.print(v1);
  
    }
    else { noTone(Buzzer);
      lcd.setCursor(0,1);
  lcd.print(v1);}


    
 
   
     
 // envoie de la valeur vers le topic MQTT
    client.publish(TOPIC_PUBLISH_POT, strpot);
    client.publish(TOPIC_PUBLISH_POT1, strpot1);
    
  
  } 
  client.loop();
  }
