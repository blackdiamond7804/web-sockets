from flask import Flask, render_template
from flask_socketio import SocketIO, emit, send
from flask_socketio import join_room, leave_room
import uuid
from flask_cors import CORS
# Necesario para importar request
from flask import request

# Inicializar la app Flask
app = Flask(__name__)
app.config['SECRET_KEY'] = 'tu_clave_secreta_aqui'
CORS(app)  # Permitir solicitudes desde cualquier origen (útil para desarrollo)

# Inicializar SocketIO con el servidor asíncrono (eventlet por defecto)
socketio = SocketIO(app, cors_allowed_origins="*")

# Diccionario para asociar session_id con nombre de usuario (opcional)
usuarios = {}

@app.route('/')
def index():
    #"""Sirve la interfaz del chat"""
    return "<h1>Bienvenido al Chat con WebSockets</h1>"

# Evento cuando un cliente se conecta
@socketio.on('connect')
def handle_connect():
    print(f'Cliente conectado: {request.sid}')
    # No asignamos nombre aún; se pedirá en el cliente

# Evento para registrar un nombre de usuario
@socketio.on('join_room')
def handle_join_room(data):

    username = data.get('username')
    room = data.get('room')
    if not username or not room:
        return
    
    usuarios[request.sid] = {
        'username': username, 
        'room': room
    }

    join_room(room)

    print(f'{username} se ha unido a la sala {room}')

    # Notificar a todos los usuarios que alguien se ha unido
    emit(
        'user_joined', 
        {'username': username}, 
        room = room, 
        include_self=False
    )

    # Enviar lista de usuarios conectados en sala
    users_in_room = [
        u['username'] 
        for u in usuarios.values() 
        if u['room'] == room
    ]

    emit('user_list', users_in_room, room=room)

# Evento para recibir y retransmitir mensajes de chat
@socketio.on('send_message')
def handle_send_message(data):

    user = usuarios.get(request.sid)

    if not user: 
        return
    
    message_id = str(uuid.uuid4()) #Genera id unico para el mensaje
    
    username = user['username']
    room = user['room']
    
    payload = {
        'id': message_id,
        'username': user['username'],
        'room': user['room'],
        'message': data.get('message'),
        'timestamp': data.get('timestamp'),
        'ttl': data.get('ttl'), # en ms
        'read': False
    }

    #print(f'[{room}] {username}: {message}')
    emit('receive_message', payload, room=user['room'])

@socketio.on('message_read')
def handle_message_read(data):

    message_id = data.get('message_id')
    sender = data.get('sender')

    if not message_id or not sender:
        return

    #Buscar socket del emisor original 
    for sid, u in usuarios.items():

        if u['username'] == sender:

            emit(
                'message_read', 
                {'message_id': message_id}, 
                room=sid
            )

            print(f'Mensaje {message_id} leído por {request.sid}, notificando a {sender}')
            break

# Evento cuando un cliente se desconecta
@socketio.on('disconnect')
def handle_disconnect():

    user = usuarios.pop(request.sid, None)
    
    if not user:
        return

    room = user['room']
    username = user['username']

    print(f'{username} salio de {room}')

    emit(
        'user_left', 
        {'username': username}, 
        room=room
    )

    users_in_room = [
        u['username'] 
        for u in usuarios.values() 
        if u['room'] == room
    ]

    emit('user_list', users_in_room, room=room)

if __name__ == '__main__':
    # Ejecutar el servidor con soporte WebSocket
    socketio.run(app, host='0.0.0.0', port=5000, debug=True)