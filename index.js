const mqtt = require('mqtt');
const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const mysql = require('mysql');
const fs = require('fs');


const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'node',
});

// Vérification de la connexion à MySQL
connection.connect((err) => {
  if (err) {
    console.error('Erreur de connexion à MySQL :', err);
  } else {
    console.log('Connecté à MySQL');
  }
});

const app = express();
const server = http.createServer(app);
const io = socketIO(server);
const port = 3000;

const lastTenValues = [];

var client = mqtt.connect('mqtt://test.mosquitto.org');
const mqttTopic = 'topic_sensor_eau';
var waterValue = 0;
app.use(express.static('public'))

client.on('connect', function () {
  client.subscribe(mqttTopic, function (err) {
    if (!err) {
      console.log('Connected to MQTT broker');
    }
  });
});

client.on('message', function (topic, message) {
  console.log(message.toString());
  if (topic === mqttTopic) {
    waterValue = parseFloat(message.toString());
    // Sauvegarder la valeur dans la base de données MySQL
    const sqlQuery = 'INSERT INTO waterValue (valeurs) VALUES (?)';
    connection.query(sqlQuery, [waterValue], (error, results, fields) => {
      if (error) {
        console.error('Erreur lors de l\'insertion dans MySQL :', error);
      } else {
        console.log('Valeur insérée dans MySQL');
      }
    });

    lastTenValues.push(waterValue);
    if (lastTenValues.length > 10) {
      lastTenValues.shift();
    }
    console.log('Historique des 10 dernières valeurs :', lastTenValues);
  }
});

io.on('connection', (socket) => {
  console.log('New WebSocket connection');

  // Send water value updates every second
  //const interval = setInterval(() => {
    //socket.emit('waterUpdate', { water: waterValue });
  //}, 1000);

  function updateWaterValue(value) {
    document.getElementById('niveau').innerHTML = value;
  }
  // Send water value updates every second
const interval = setInterval(() => {
  socket.emit('waterUpdate', { water: waterValue });
  updateWaterValue(waterValue); // Mettre à jour la valeur du niveau d'eau dans le HTML
}, 1000);

  // Handle WebSocket connection closure
  socket.on('disconnect', () => {
    console.log('WebSocket connection closed');
    clearInterval(interval);
  });
});

// Send update to all connected WebSocket clients every 5 seconds
io.on('connection', (socket) => {
  console.log('A user connected');

  // Send the initial payload value when a new WebSocket client connects
  socket.emit('updatePayload', waterValue);
});

app.get('/water', (req, res) => {
  const html = `
  <!DOCTYPE html>
  <html>
      <head>
          <script src="https://cdnjs.cloudflare.com/ajax/libs/Chart.js/2.9.3/Chart.min.js"></script>
          <link rel="stylesheet" type="text/css" href="https://stackpath.bootstrapcdn.com/bootstrap/4.4.1/css/bootstrap.min.css">
          
      </head>
  <body>
  <meta http-equiv="refresh" content="60">
  <h1>Simple system dashboard</h1>
  Message
  <input type="text" id="messageInput">
  <button onclick="sendMessage()"> Valider</button>
  <br>
  Seuil E:
  <input type="text" id="seuilE">
  <button onclick="sendSeuilE()"> Valider</button>
  <br>
  Seuil P:
  <input type="text" id="seuilP">
  <button onclick="sendSeuilP()"> Valider</button>
  <br>
  Seuil S:
  <input type="text" id="seuilS">
  <button onclick="sendSeuilS()"> Valider</button>
  <br>
  
  <table width="230px" border="1">
  <meta http-equiv="refresh" content="2">
      <tr>
          <td  width="100px"><b> niveau d'eau: </b></td>
      <td><output name="niveau" id="niveau">${waterValue}</output></td>
          <td  width="100px"><b> L </b></td>
      </tr>
  
      <tr>
          <td width="100px"><b>niveau de PH: </b></td>
          <td width="50px"><b id="ph"></b></td>
          <td width="100px"><b>PH</b></td>
      </tr>
  
      <tr>
          <td width="100px"><b>Son: </b></td>
          <td width="50px"><b id="sound"></b></td>
          <td width="100px"><b> dB </b></td>
      </tr>
  </table>
  
  
  <table width="100%" >
  
      <tr>
          <td  width="33%"><canvas id="tempChart"></canvas></td>
          <td  width="33%"><canvas id="lumChart"></canvas></td>
          <td  width="34%"><canvas id="soundChart"></canvas></td>
      </tr>
      <tr>
          <td  width="33%"><b>niveau d'eau</b></td>
          <td  width="33%"><b>PH</b></td>
          <td  width="34%"><b>Sound</b></td>
      </tr>
  </table>
  
      
  
  
  </body>
  </html>
  
  
  <script>
  
  var maxValues=5;
  var tempUpdateCount=0;
  var lumUpdateCount=0;
  var soundUpdateCount=0;
  
  
  let tempChartDisplay = document.getElementById('tempChart').getContext('2d');
  tempConfig = {
      type: 'line',
      data: {
          datasets: [{
              label: "niveau d'eau",
              data: [${lastTenValues}],
              backgroundColor: 'green'
          }]
      },
      options: {
          scales: {
              x: {
                  display: true,
                  min: 0, // Fixe la valeur minimale de l'axe des x à 0
                  max: 50 // Fixe la valeur maximale de l'axe des x à 50
              },
              y: {
                  display: true,
                  min: 0, // Fixe la valeur minimale de l'axe des y à 0
                  max: 50 // Fixe la valeur maximale de l'axe des y à 50
              }
          }
      }
  };
  
  let temperatureChart = new Chart(tempChartDisplay, tempConfig);
  
  
      lumConfig={
          type:'line',
          data:{
              datasets:[{
                  label:"PH",
                  data:[
                  ],
                  backgroundColor:'blue',
                  fill:'false'
              }],
  
          },
          options:{
              
  
          }
      }
      let lumChart= new Chart(document.getElementById('lumChart').getContext('2d'),lumConfig) ; 
  
  
  soundConfig={
          type:'bar',
          data:{
              datasets:[{
                  label:"Niveau sonore",
                  data:[
                  ],
                  backgroundColor:'red',
                  fill:'false'
              }],
  
          },
          options:{}
      }
  
      let soundChart= new Chart(document.getElementById('soundChart').getContext('2d'),soundConfig) ; 
  
  </script>
  
  
  
  <script>
  
  
  function updateTempChart(newValue){
      let today = new Date();
      tempConfig.data.labels.push(today.getHours() 
                      + ":" + today.getMinutes()
                      +" : "+today.getSeconds());
  
                  tempConfig.data.datasets.forEach(function(dataset) {
                          
                          dataset.data.push(newValue);
                      });
  
                  if(tempUpdateCount>maxValues){
                      temperatureChart.data.labels.shift();
                      temperatureChart.data.datasets[0].data.shift();
                  }
                  else
                      tempUpdateCount++;
                  temperatureChart.update();
  }
  
  function updateLumChart(newValue){
      let today = new Date();
      lumConfig.data.labels.push(today.getHours() 
                      + ":" + today.getMinutes()
                      +" : "+today.getSeconds());
  
                  lumConfig.data.datasets.forEach(function(dataset) {
                          
                          dataset.data.push(newValue);
                      });
  
                  if(lumUpdateCount>maxValues){
                      lumChart.data.labels.shift();
                      lumChart.data.datasets[0].data.shift();
                  }
                  else
                      lumUpdateCount++;
                  lumChart.update();
  }
  
  function updateSoundChart(newValue){
      let today = new Date();
      soundConfig.data.labels.push(today.getHours() 
                      + ":" + today.getMinutes()
                      +" : "+today.getSeconds());
  
                  soundConfig.data.datasets.forEach(function(dataset) {
                          
                          dataset.data.push(newValue);
                      });
  
                  if(soundUpdateCount>maxValues){
                      soundChart.data.labels.shift();
                      soundChart.data.datasets[0].data.shift();
                  }
                  else
                      soundUpdateCount++;
                  soundChart.update();
  }
      function loadDoc(link,id) {
          
          
          
  
  
        var xhttp = new XMLHttpRequest();
        xhttp.onreadystatechange = function() {
          if (this.readyState == 4 && this.status == 200) {
              var s = this.responseText;
              var result;
              if (s.indexOf('.')>0)
                  result=s.split('.')[0]+"."+s.split('.')[1].substring(0,2);
              else 
                  result=s;
  
  
          //Refresh charts
              if(id=="temp"){
                  updateTempChart(result);
              }
              if(id=="lum"){
                  updateLumChart(s);
              }
              if(id=="sound"){
                  updateSoundChart(s);
              }
  
  
          document.getElementById(id).innerHTML = result;
  
  
          }
        };
        xhttp.open("GET", link, true);
        xhttp.send();
      }
  
      setInterval(function(){
          loadDoc("http://127.0.0.1:3000/getTemp","temp")
      }, 800);
  
  
      setInterval(function(){
          loadDoc("http://127.0.0.1:3000/getLum","lum")
      }, 2000);
  
  
      setInterval(function(){
          loadDoc("http://127.0.0.1:3000/getSound","sound")
      }, 5000);
  
  
  
  function sendMessage(){
      var message= document.getElementById("messageInput").value;
  
  
        var xhttp = new XMLHttpRequest();
        xhttp.onreadystatechange = function() {
          if (this.readyState == 4 )
           if (this.status == 200) {
              var s = this.responseText;
              if(s =="OK")
                  alert("Message set");
              else
                  alert(s);
  
          }
              else
              alert("Unknown error");
  
        };
        xhttp.open("GET", "http://127.0.0.1:3000/setMessage/"+message, true);
        xhttp.send();
  
  }
  
  
  
  function sendSeuilT(){
      var sTemp= document.getElementById("seuilT").value;
  
  
        var xhttp = new XMLHttpRequest();
        xhttp.onreadystatechange = function() {
          if (this.readyState == 4 )
           if (this.status == 200) {
              var s = this.responseText;
              if(s =="OK")
                  alert("Seuil Température set");
              else
                  alert(s);
  
          }
              else
              alert("Unknown error");
  
        };
        xhttp.open("GET", "http://127.0.0.1:3000/setSeuilTemp/"+sTemp, true);
        xhttp.send();
  
  }
  
  
  function sendSeuilL(){
      var sLum= document.getElementById("seuilL").value;
  
  
        var xhttp = new XMLHttpRequest();
        xhttp.onreadystatechange = function() {
          if (this.readyState == 4 )
           if (this.status == 200) {
              var s = this.responseText;
              if(s =="OK")
                  alert("Seuil Luminosité set");
              else
                  alert(s);
  
          }
              else
              alert("Unknown error");
  
        };
        xhttp.open("GET", "http://127.0.0.1:3000/setSeuilLum/"+sLum, true);
        xhttp.send();
  
  }
  
  
  function sendSeuilS(){
      var sSound= document.getElementById("seuilS").value;
  
  
        var xhttp = new XMLHttpRequest();
        xhttp.onreadystatechange = function() {
          if (this.readyState == 4 )
           if (this.status == 200) {
              var s = this.responseText;
              if(s =="OK")
                  alert("Seuil Sound set");
              else
                  alert(s);
  
          }
              else
              alert("Unknown error");
  
        };
        xhttp.open("GET", "http://127.0.0.1:3000/setSeuilSound/"+sSound, true);
        xhttp.send();
  
  }
  </script>
  </html>
    `;
  
    res.send(html);
  });
  server.listen(port, () => {
    console.log(`Server started on port ${port}`);
  });