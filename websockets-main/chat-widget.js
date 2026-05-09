// Se crea un nuevo componente HTML personalizado llamado <chat-widget>
class ChatWidget extends HTMLElement {

  constructor() {
    super(); // Llama al constructor de HTMLElement

    // Crea un Shadow DOM (DOM encapsulado, aislado del resto de la página)
    this.attachShadow({ mode: 'open' });

    this._socket = null;     // Conexión WebSocket con el servidor
    this._username = '';  // Nombre del usuario actual
    this._room = '';
    //this._users = [];

    // Renderiza el HTML del componente
    this._render();

    // Guarda referencias a elementos del DOM
    this._cacheDOM();
  }

  // Se ejecuta automáticamente cuando el componente se agrega al HTML
  connectedCallback() {
    this._connectSocket();
    this._bindEvents();    // Activar eventos de botones e inputs
  }

  // Se ejecuta cuando el componente se elimina del DOM (estructura jerárquica, en forma de árbol, que crea el navegador al cargar una página web)
  disconnectedCallback() {
    // Cierra la conexión si existe
    this._socket?.disconnect();
  }

  _render() {
    this.shadowRoot.innerHTML = `
      <!-- Importa el CSS externo -->
      <link rel="stylesheet" href="chat-widgets.css">

      <!-- ===== LOGIN ===== -->
      <div class="login-panel" id="loginPanel">
        <h2>Private Chat</h2>
        <input id="usernameInput" placeholder="User" />
        <input id="roomInput" placeholder="Private Room" />
        <button id="loginBtn">Join Chat</button>
      </div>

      <!-- ===== CHAT (inicialmente oculto) ===== -->
      <div class="chat-panel hidden" id="chatPanel">

        <div class="top-bar">
          <div>
            Room: <strong id="roomName"></strong>
          </div>
          <div>
            Users: <span id="usersCount">0</span>
          </div>
        </div>

        <ul id="userItems"></ul>

        <ul class="messages" id="messagesList"></ul>

        <!-- Lista de usuarios 
        <div class="users-list">
          <strong>En línea:</strong> <span id="usersCount">0</span>
        </div> -->
        
        <!-- Área de entrada de mensaje -->
        <div class="input-area">
          <input id="messageInput" placeholder="Message..." />

          <select id="ttlSelect">
            <option value="10000">10 seconds</option>
            <option value="60000">1 minute</option>
            <option value="300000">5 minutes</option>
          </select>

          <button id="sendBtn">➤</button>
        </div>
      </div>
    `;
  }

  _cacheDOM() {

    const $ = (id) => this.shadowRoot.getElementById(id);

    this.loginPanel = $('loginPanel');
    this.chatPanel = $('chatPanel');           // Panel chat

    this.usernameInput = $('usernameInput');
    this.roomInput = $('roomInput');           // Input sala
       
    this.loginBtn = $('loginBtn');  

    this.messageInput = $('messageInput');     // Input mensaje
    this.sendBtn = $('sendBtn');   

    this.messagesList = $('messagesList');     // Lista mensajes

    this.userItems = $('userItems');           // Lista usuarios

    this.usersCount = $('usersCount');         

    this.roomName = $('roomName');           // Nombre sala

    this.ttlSelect = $('ttlSelect');         // Selector TTL
  }

  _bindEvents() {

    this.loginBtn.onclick = () => this._handleLogin();

    this.sendBtn.onclick = () => this._sendMessage();

    this.messageInput.onkeypress = (e) => {

      if (e.key === 'Enter'){ 
        this._sendMessage();
      }
    };

    this.usernameInput.onkeypress = (e) => {
      if (e.key === 'Enter') this._handleLogin();
    };

    this.roomInput.onkeypress = (e) => {
      if (e.key === 'Enter') this._handleLogin();
    };
  }

  _connectSocket() {

    // Obtiene URL del servidor desde el HTML o usa localhost
    const url = this.getAttribute('server-url') || 'http://localhost:5000';

    // Conecta con el servidor usando Socket.IO
    this._socket = io(url);

    // Cuando un usuario se une
    this._socket.on('user_joined', (data) => {
      this._addSystemMessage(`${data.username} se unió`)
    });

    // Cuando un usuario se va
    this._socket.on('user_left', (data) => {
      this._addSystemMessage(`${data.username} salió`)
    });

    // Lista actualizada de usuarios
    this._socket.on('user_list', (users) => {
      // this._users = users;        // Guarda lista
      this._renderUserList(users);     // Actualiza UI
    });

    this._socket.on('receive_message', (data) => {
      const own = data.username === this._username;
      this._displayMessage(data, own);

      if(!own){
        this._socket.emit('message_read',{
          message_id: data.id,
          sender: data.username
        });
      }
    });

    this._socket.on('message_read', (data) => {
      const status = this.shadowRoot.querySelector(
        `[data-status="${data.message_id}"]`
      );

      if(status){
        status.textContent = 'Read';
      }
    });
  }

  _handleLogin() {

    // Obtener nombre sin espacios
    const name = this.usernameInput.value.trim();
    const room = this.roomInput.value.trim();

    // Validar que no esté vacío
    if (!name || !room) return;

    this._username = name;
    this._room = room;

    this._socket.emit('join_room', {
      username: name,
      room: room
    });

    //this._socket.emit('set_username', { username: name });
    this.roomName.textContent = room;

    // Cambiar de vista (login → chat)
    this.loginPanel.classList.add('hidden');
    this.chatPanel.classList.remove('hidden');
  }

  _sendMessage() {

    const message = this.messageInput.value.trim();

    // Validar mensaje y conexión
    if (!message) return;

    const ttl = parseInt(this.ttlSelect.value);

    // Enviar mensaje al servidor
    this._socket.emit('send_message', {
      message,
      ttl,
      timestamp: new Date().toLocaleTimeString()
    });

    // Limpiar input
    this.messageInput.value = '';
  }

  _displayMessage(data, own = false) {

    const li = document.createElement('li');

    li.classList.add('message');

    // Si es tu mensaje → estilo diferente
    if (own) {
      li.classList.add('own-message');
    }

    li.innerHTML = `
      <div class="user-line">
        <div class="avatar">
          ${data.username.charAt(0).toUpperCase()}
        </div>
        
        <strong>${data.username}</strong>
      </div>
      <div>${data.message}</div>
      <div class="meta">
        ${data.timestamp}
        <span data-status="${data.id}">
          ${own ? 'Sent': ''}
        </span>
      </div>

      <div class="ttl" id="ttl-${data.id}"></div>
    `;
    // Agregar a la lista
    this.messagesList.appendChild(li);

    // Scroll automático hacia abajo
    this.messagesList.scrollTop = this.messagesList.scrollHeight;

    let remaining = data.ttl / 1000; // Convertir a segundos

    const ttlDiv = li.querySelector(`#ttl-${data.id}`);

    ttlDiv.textContent = `Expires in ${remaining}s`;

    const interval = setInterval(() => {
      remaining--;

      ttlDiv.textContent = `Expires in ${remaining}s`;

      if(remaining <= 0){
        clearInterval(interval);
        li.remove();
      }
    }, 1000);
  }

  _addSystemMessage(text) {

    const li = document.createElement('li');

    li.textContent = text;
    li.classList.add('system-message');

    this.messagesList.appendChild(li);
  }

  _renderUserList(users) {

    // Limpiar lista
    this.userItems.innerHTML = '';

    // Recorrer usuarios
    users.forEach(user => {
      const li = document.createElement('li');
      li.textContent = user;
      this.userItems.appendChild(li);
    });

    // Actualizar contador
    this.usersCount.textContent = users.length;
  }
}

// Registrar el componente para usarlo como <chat-widget>
customElements.define('chat-widget', ChatWidget);