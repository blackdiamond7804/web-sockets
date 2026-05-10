                Universidad de las Fuerzas Armadas ESPE
Nombre: Pablo Antonio Campoverde Jimenez 
Fecha: Miercoles 6 de mayo de 2026

1. Descripcion de las funcionalidades implementadas.
    1.1 Descripcion del Proyecto
    Aplicacion de chat en tiempo real desarrollada con Flask, Flask-SocketIO y Web Components. El sistema permite la comunicacion entre multiples usuarios mediante salas privadas utilizando WebSockets para mantener una conexion bidireccional en tiempo real entre cliente y servidor.
    La aplicacion implementa mensajes temporales con expiracion automatica y confirmaciones de lectura similares a plataformas modernas de mensajeria

    1.2Funcionalidades Implementadas 
    1.2.1 Conexion en tiempo real
    Los usuarios pueden conectarse al servidor mediante Socket.IO y comunicarse instantaneamente

    1.2.2 Salas Privadas
    Cada usuario puede ingresar a una sala especifica mediante un nombre de sala personalizado

    1.2.3 Lista de usuarios conectados
    La aplicacion muestra dinamicamente los usuarios activos dentro de la sala

    1.2.4 Mensajes temporales (TTL)
    Los mensajes tienen un tiempo de vida configurable:
    -10 segundos 
    -1 minuto
    -5 minutos
    Al finnalizar el tiempo configurado, el mensaje desaparece si y solo si el usuario lo veo o lo lee y si no se mantendra

    1.2.5 Confirmaciones de Lectura
    Cuando un usuario recibe un mensaje:
    -el cliente envia un evento 'message_read'
    -el servidor notfica al remitente
    -el mensaje cambia de estado de 'Sent' a 'Read'

    1.2.6 Interfaz moderna 
    La interfaz fue diseñada utilizando 
    -Glassmorphism
    -Gradientes modernos 
    -Diseño responsive
    -Animaciones suaves
    -Avatares automaticos

    1.3 Tecnologias utilizadas
    1.3.1 Backend
    -Python
    -Flask
    -Flask-SocketIO
    -Flask-CORS

    1.3.2 Frontend
    -HTML5
    -CSS3
    -JavaScript
    -Web Components
    -Socket.IO Client

2. Instrucciones paso a paso para ejecutar la aplicacion.
    2.1 Clonar el repositorio: https://github.com/blackdiamond7804/web-sockets.git

    2.2 Entrar a la carpeta del proyecto: cd chat-websocket
    
    2.3 Instalar depedencias: pip install flask flask-socketio flask-cors eventlet

    2.4 Ejecutar el servidor: python app.py, el servidor iniciara en: http://localhost:5000

    2.5 Abrir el frontend: abrir el archivo index.html en el navegador

3. Explicacion tecnica de como se implementaron los mensajes temporales y las confirmaciones de lectura.
    3.1 Implementacion de Mensajes Temporales (TTL)
    Cada mensaje enviado incluye un atributo 'ttl' (Time To Live) en milisegundos
    Ejemplo:
    {
        message,
        ttl,
        timestamp
    }
    Cuando el cliente recibe el menssaje:
        1. se crea un contador 
        2. se actualiza el tiempo restante cada segundo
        3. cuando el contador llega a cero:
            -se elimina el mensaje DOM
            -se limpia el intervalo
        
    3.2 Implememtacion principal
    const interval = setInterval(() => {
        remaining--;

        if(remaining <= 0){
            clearInterval(interval);
            li.remove();
        }
    }, 1000);

    3.2 Implementacion de Confirmaciones 
    Cuando un usuario recibe un mensaje:
    socket.emit('message_read', {
        message_id: data.id,
        sender: data.username
    });

    El servidor busca al usuario remitente mediante el 'session id' y le envia el evento de confirmacion:
    emit(
        'message_read',
        {'message_id': message_id},
        room = sid
    )

    Finalmente, el cliente actualiza visualmente el estado del mensaje:
    status.textContent = 'Read';

    3.3 Flujo de Eventos Socket.IO
    3.3.1 Eventos implementados
    | Evento            | Descripción               |
    |-------------------|---------------------------|
    | `connect`         | Usuario conectado         |
    |-------------------|---------------------------|
    | `join_room`       | Usuario entra a una sala  |
    |-------------------|---------------------------|
    | `send_message`    | Envío de mensajes         |
    |-------------------|---------------------------|
    | `receive_message` | Recepción de mensajes     |
    |-------------------|---------------------------|
    | `message_read`    | Confirmación de lectura   |
    |-------------------|---------------------------|
    | `user_joined`     | Usuario entra a la sala   |
    |-------------------|---------------------------|
    | `user_left`       | Usuario sale de la sala   |
    |-------------------|---------------------------|
    | `disconnect`      | Usuario desconectado      |
    |-------------------|---------------------------|

4. Capturas de pantalla o diagrama de flujo de los eventos SocketIO utilizados

4.1 Login
![Login](assets/Login.png)
4.2 Sala de Chat
![Chat](assets/Sala%20chat.png)
4.3 Confirmaciones de Lectura