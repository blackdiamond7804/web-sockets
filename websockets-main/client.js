const io = require('socket.io-client');
const readline = require('readline');

// Configuración del servidor (cambia la URL si es necesario)
const SERVER_URL = 'http://localhost:5000';

// Conectar al servidor Socket.IO
const socket = io(SERVER_URL, {
    transports: ['websocket', 'polling']  // asegura compatibilidad
});

// Interfaz para leer líneas desde la terminal
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

let username = '';
let room = '';

// Función para preguntar el nombre de usuario (usando Promise + arrow functions)
const askCredentials = () => {
    return new Promise((resolve) => {

        rl.question('👤 User: ', (userAnswer) => {

            rl.question('Private Room:', (roomAnswer) => {
                resolve({
                    username: userAnswer.trim(),
                    room: roomAnswer.trim()
                });
            });
            //resolve(answer.trim());
        });
    });
};

// Función para enviar mensajes al chat
const sendMessage = (message) => {
    if (message === '/salir') {
        console.log('🔌 Desconectando...');
        socket.disconnect();
        process.exit(0);
    }

    socket.emit('send_message', {
        message: message,
        ttl: 10000,
        timestamp: new Date().toLocaleTimeString()
    });
};

// Función para mostrar mensajes del chat
const displayMessage = (data, isOwn = false) => {
    const prefix = isOwn 
    ? '📤 Tú' 
    : `📨 ${data.username}`;

    console.log(
        `${prefix} [${data.timestamp || ''}]: ${data.message}`
    );
};

// Eventos del socket (todos con arrow functions)

socket.on('connect', () => {
    console.log('✅ Conected to the chat server.');
    askCredentials().then((data) => {
        username = data.username;
        room = data.room;

        socket.emit('join_room', { 
            username,
            room
        });

        console.log(
            `🎉 You enter the room, ${room}`
        );

        console.log(' Write /salir to exit.\n')

        rl.prompt();
    });
});

socket.on('user_joined', (data) => {
    console.log(`🟢 ${data.username} entered the room.`);
});

socket.on('user_left', (data) => {
    console.log(`🔴 ${data.username} left the room.`);
});

socket.on('user_list', (users) => {
    console.log(
        `👥 Users connected: ${users.join(', ')}`
    );
});

socket.on('receive_message', (data) => {

    const isOwn = data.username === username;
    displayMessage(data, isOwn);

    if (!isOwn){
        socket.emit('message_read', {
            message_id: data.id,
            sender: data.username
        });
    }

    rl.prompt(); // vuelve a mostrar el prompt después de un mensaje entrante
});

socket.on('message_read', (data) => {
    console.log(`✅ read your message (${data.message_id})`);
});

socket.on('disconnect', () => {
    console.log('⚠️ Disconnected from the server.');
    process.exit(0);
});

// Manejo de entrada del usuario (con arrow function)
rl.on('line', (input) => {
    if (input.trim()) {
        sendMessage(input.trim());
    }
    rl.prompt();
}).on('close', () => {
    socket.disconnect();
    process.exit(0);
});

// Configurar el prompt
rl.setPrompt('> ');