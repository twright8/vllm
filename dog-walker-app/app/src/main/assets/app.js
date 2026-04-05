// ===== Paws Out - Dog Walker Signal App =====

// --- State ---
const state = {
    myDog: null,
    status: 'home',       // home | getting-ready | walking
    walkStart: null,
    timerInterval: null,
    nearbyDogs: [],
    favorites: new Set(),
    chats: {},             // dogId -> [messages]
    currentChat: null,
    location: null,
    range: 500,            // meters
};

// --- Simulated nearby dogs (in real app, this would be a backend) ---
const simulatedDogs = [
    { id: 'd1', name: 'Luna', breed: 'Border Collie', size: 'medium', energy: 'hyper', tags: ['playful', 'friendly'], status: 'getting-ready', lat: 0.003, lng: 0.002 },
    { id: 'd2', name: 'Max', breed: 'Labrador', size: 'large', energy: 'moderate', tags: ['friendly', 'good-with-small'], status: 'walking', lat: -0.002, lng: 0.004 },
    { id: 'd3', name: 'Bella', breed: 'Cockapoo', size: 'small', energy: 'chill', tags: ['shy', 'senior'], status: 'home', lat: 0.001, lng: -0.003 },
    { id: 'd4', name: 'Charlie', breed: 'French Bulldog', size: 'small', energy: 'moderate', tags: ['puppy', 'playful'], status: 'getting-ready', lat: -0.004, lng: -0.001 },
    { id: 'd5', name: 'Daisy', breed: 'German Shepherd', size: 'large', energy: 'hyper', tags: ['on-leash-only', 'nervous'], status: 'walking', lat: 0.005, lng: 0.001 },
    { id: 'd6', name: 'Milo', breed: 'Beagle', size: 'medium', energy: 'hyper', tags: ['friendly', 'playful', 'good-with-big'], status: 'getting-ready', lat: -0.001, lng: 0.005 },
    { id: 'd7', name: 'Rosie', breed: 'Shih Tzu', size: 'small', energy: 'chill', tags: ['senior', 'good-with-small'], status: 'home', lat: 0.002, lng: -0.004 },
    { id: 'd8', name: 'Bear', breed: 'Bernese Mountain Dog', size: 'large', energy: 'moderate', tags: ['friendly', 'good-with-small', 'good-with-big'], status: 'walking', lat: -0.003, lng: -0.003 },
];

// --- Persistence ---
function save() {
    const data = {
        myDog: state.myDog,
        favorites: [...state.favorites],
        chats: state.chats,
        range: state.range,
    };
    localStorage.setItem('pawsout', JSON.stringify(data));
}

function load() {
    try {
        const data = JSON.parse(localStorage.getItem('pawsout'));
        if (data) {
            state.myDog = data.myDog;
            state.favorites = new Set(data.favorites || []);
            state.chats = data.chats || {};
            state.range = data.range || 500;
        }
    } catch (e) { /* ignore */ }
}

// --- Navigation ---
function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
}

// --- Setup Screen ---
function initSetup() {
    const form = document.getElementById('dog-form');

    // Size picker
    document.querySelectorAll('.size-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.size-btn').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
        });
    });

    // Energy picker
    document.querySelectorAll('.energy-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.energy-btn').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
        });
    });

    // Tags picker
    document.querySelectorAll('.tag-btn').forEach(btn => {
        btn.addEventListener('click', () => btn.classList.toggle('selected'));
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('dog-name').value.trim();
        if (!name) return;

        const breed = document.getElementById('dog-breed').value.trim() || 'Mixed';
        const size = document.querySelector('.size-btn.selected')?.dataset.size || 'medium';
        const energy = document.querySelector('.energy-btn.selected')?.dataset.energy || 'moderate';
        const tags = [...document.querySelectorAll('.tag-btn.selected')].map(b => b.dataset.tag);

        state.myDog = { name, breed, size, energy, tags };
        save();
        initDashboard();
        showScreen('screen-dashboard');
    });
}

// --- Dashboard ---
function initDashboard() {
    if (!state.myDog) return;

    // Update my dog display
    const initial = state.myDog.name.charAt(0).toUpperCase();
    document.getElementById('my-dog-avatar').textContent = initial;
    document.getElementById('my-dog-name-display').textContent = state.myDog.name;
    document.getElementById('my-dog-details').textContent =
        `${state.myDog.breed} - ${capitalize(state.myDog.size)} - ${capitalize(state.myDog.energy)}`;

    // Status buttons
    document.querySelectorAll('.status-btn').forEach(btn => {
        btn.addEventListener('click', () => setStatus(btn.dataset.status));
    });
    setStatus('home');

    // Load simulated nearby dogs
    loadNearbyDogs();

    // Settings button
    document.getElementById('btn-settings').addEventListener('click', () => {
        showSettings();
        showScreen('screen-settings');
    });

    // Bottom nav
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            if (tab === 'home-tab') showScreen('screen-dashboard');
            else if (tab === 'map-tab') { showScreen('screen-map'); renderMap(); }
            else if (tab === 'chat-tab') { showScreen('screen-chat'); renderChatList(); }
        });
    });

    // Back buttons
    document.getElementById('btn-back-map').addEventListener('click', () => showScreen('screen-dashboard'));
    document.getElementById('btn-back-chat').addEventListener('click', () => showScreen('screen-dashboard'));
    document.getElementById('btn-back-convo').addEventListener('click', () => { showScreen('screen-chat'); renderChatList(); });
    document.getElementById('btn-back-settings').addEventListener('click', () => showScreen('screen-dashboard'));

    // Chat send
    document.getElementById('btn-send').addEventListener('click', sendMessage);
    document.getElementById('chat-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') sendMessage();
    });

    // Simulate status changes periodically
    setInterval(simulateStatusChanges, 15000);
}

function setStatus(status) {
    state.status = status;
    document.querySelectorAll('.status-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.status === status);
    });

    const timer = document.getElementById('walk-timer');
    if (status === 'walking') {
        state.walkStart = Date.now();
        timer.classList.remove('hidden');
        clearInterval(state.timerInterval);
        state.timerInterval = setInterval(updateTimer, 1000);
    } else {
        timer.classList.add('hidden');
        clearInterval(state.timerInterval);
        state.walkStart = null;
    }
}

function updateTimer() {
    if (!state.walkStart) return;
    const elapsed = Math.floor((Date.now() - state.walkStart) / 1000);
    const min = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const sec = String(elapsed % 60).padStart(2, '0');
    document.getElementById('timer-display').textContent = `${min}:${sec}`;
}

// --- Nearby Dogs ---
function loadNearbyDogs() {
    // Filter to only active dogs (not home)
    state.nearbyDogs = simulatedDogs.filter(d => d.status !== 'home');
    renderNearbyDogs();
    renderFavorites();
}

function renderNearbyDogs() {
    const list = document.getElementById('nearby-list');
    const activeDogs = simulatedDogs.filter(d => d.status !== 'home');
    document.getElementById('nearby-count').textContent = activeDogs.length;

    if (activeDogs.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <div class="paw-icon medium">&#128054;</div>
                <p>No dogs nearby yet.</p>
                <p class="subtle">Set your status and dogs in your area will appear here!</p>
            </div>`;
        return;
    }

    list.innerHTML = activeDogs.map((dog, i) => `
        <div class="nearby-dog-card">
            <div class="dog-avatar avatar-${(i % 8) + 1}">${dog.name.charAt(0)}</div>
            <div class="dog-main">
                <div class="dog-name">
                    <span class="status-dot ${dog.status}"></span>
                    ${dog.name}
                </div>
                <div class="dog-meta">${dog.breed} - ${capitalize(dog.size)} - ${capitalize(dog.energy)}</div>
                <div class="dog-tags">
                    ${dog.tags.map(t => `<span class="mini-tag">${t}</span>`).join('')}
                </div>
            </div>
            <div class="dog-actions">
                <button class="action-btn star ${state.favorites.has(dog.id) ? 'favorited' : ''}"
                    onclick="toggleFavorite('${dog.id}')" title="Favorite">
                    ${state.favorites.has(dog.id) ? '&#11088;' : '&#9734;'}
                </button>
                <button class="action-btn wave" onclick="waveTo('${dog.id}')" title="Wave">
                    &#128075;
                </button>
            </div>
        </div>
    `).join('');
}

function renderFavorites() {
    const list = document.getElementById('favorites-list');
    const favDogs = simulatedDogs.filter(d => state.favorites.has(d.id));
    document.getElementById('fav-count').textContent = favDogs.length;

    if (favDogs.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <div class="paw-icon medium">&#11088;</div>
                <p>No favorites yet.</p>
                <p class="subtle">Tap the star on a nearby dog to add them!</p>
            </div>`;
        return;
    }

    list.innerHTML = favDogs.map((dog, i) => {
        const statusText = dog.status === 'getting-ready' ? 'Getting ready...' :
                          dog.status === 'walking' ? 'Out walking!' : 'At home';
        return `
        <div class="nearby-dog-card">
            <div class="dog-avatar avatar-${(simulatedDogs.indexOf(dog) % 8) + 1}">${dog.name.charAt(0)}</div>
            <div class="dog-main">
                <div class="dog-name">
                    <span class="status-dot ${dog.status}"></span>
                    ${dog.name}
                </div>
                <div class="dog-meta">${statusText}</div>
            </div>
            <div class="dog-actions">
                <button class="action-btn star favorited"
                    onclick="toggleFavorite('${dog.id}')" title="Remove favorite">
                    &#11088;
                </button>
            </div>
        </div>`;
    }).join('');
}

function toggleFavorite(dogId) {
    if (state.favorites.has(dogId)) {
        state.favorites.delete(dogId);
    } else {
        state.favorites.add(dogId);
    }
    save();
    renderNearbyDogs();
    renderFavorites();
}

function waveTo(dogId) {
    const dog = simulatedDogs.find(d => d.id === dogId);
    if (!dog) return;

    if (!state.chats[dogId]) {
        state.chats[dogId] = [];
    }

    // Add a wave message if this is first contact
    if (state.chats[dogId].length === 0) {
        state.chats[dogId].push({
            from: 'me',
            text: `${state.myDog.name} waves at ${dog.name}! 🐾`,
            time: Date.now()
        });
        // Simulate response
        setTimeout(() => {
            state.chats[dogId].push({
                from: dog.id,
                text: `${dog.name} wags tail! Want to walk together? 🐕`,
                time: Date.now()
            });
            save();
        }, 1500);
    }

    save();
    state.currentChat = dogId;
    openConversation(dogId);
}

// --- Map ---
function renderMap() {
    const canvas = document.getElementById('map-canvas');
    const dogsLayer = document.getElementById('map-dogs');

    // Draw a simple grid-based map
    canvas.innerHTML = '';
    canvas.style.background = '#E8E0D8';

    // Add grid lines for visual reference
    let gridHTML = '<svg width="100%" height="100%" style="position:absolute;top:0;left:0">';
    for (let i = 0; i < 20; i++) {
        const pct = (i / 20) * 100;
        gridHTML += `<line x1="${pct}%" y1="0" x2="${pct}%" y2="100%" stroke="#D5CEC6" stroke-width="1"/>`;
        gridHTML += `<line x1="0" y1="${pct}%" x2="100%" y2="${pct}%" stroke="#D5CEC6" stroke-width="1"/>`;
    }
    // Add some "roads"
    gridHTML += `<line x1="25%" y1="0" x2="25%" y2="100%" stroke="#C8BFB5" stroke-width="4"/>`;
    gridHTML += `<line x1="0" y1="40%" x2="100%" y2="40%" stroke="#C8BFB5" stroke-width="4"/>`;
    gridHTML += `<line x1="60%" y1="0" x2="60%" y2="100%" stroke="#C8BFB5" stroke-width="4"/>`;
    gridHTML += `<line x1="0" y1="75%" x2="100%" y2="75%" stroke="#C8BFB5" stroke-width="4"/>`;
    // Park area
    gridHTML += `<rect x="30%" y="45%" width="25%" height="25%" rx="8" fill="#C8E6C9" opacity="0.6"/>`;
    gridHTML += `<text x="42.5%" y="58%" text-anchor="middle" fill="#4CAF50" font-size="12" font-weight="bold">Park</text>`;
    gridHTML += '</svg>';
    canvas.innerHTML = gridHTML;

    // Place dog pins
    dogsLayer.innerHTML = '';

    // Add "You" pin at center
    const youPin = document.createElement('div');
    youPin.className = 'map-pin';
    youPin.style.left = '50%';
    youPin.style.top = '50%';
    youPin.innerHTML = `
        <div class="pin-dot" style="background:var(--primary);width:30px;height:30px;"></div>
        <div class="pin-label" style="color:var(--primary);">${state.myDog ? state.myDog.name : 'You'} (You)</div>
    `;
    dogsLayer.appendChild(youPin);

    // Add nearby dogs
    simulatedDogs.forEach(dog => {
        const colors = {
            'home': 'var(--gray)',
            'getting-ready': 'var(--green)',
            'walking': 'var(--orange)'
        };
        // Convert lat/lng offset to percentage position
        const x = 50 + (dog.lng / 0.01) * 40;
        const y = 50 - (dog.lat / 0.01) * 40;

        const pin = document.createElement('div');
        pin.className = 'map-pin';
        pin.style.left = `${Math.max(5, Math.min(95, x))}%`;
        pin.style.top = `${Math.max(5, Math.min(95, y))}%`;
        pin.innerHTML = `
            <div class="pin-dot" style="background:${colors[dog.status]}"></div>
            <div class="pin-label">${dog.name}</div>
        `;
        pin.addEventListener('click', () => {
            alert(`${dog.name} - ${dog.breed}\nStatus: ${capitalize(dog.status)}\nEnergy: ${capitalize(dog.energy)}\nTags: ${dog.tags.join(', ')}`);
        });
        dogsLayer.appendChild(pin);
    });
}

// --- Chat ---
function renderChatList() {
    const list = document.getElementById('chat-list');
    const chatDogIds = Object.keys(state.chats).filter(id => state.chats[id].length > 0);

    if (chatDogIds.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <div class="paw-icon medium">&#128172;</div>
                <p>No messages yet.</p>
                <p class="subtle">Tap "Wave" on a nearby dog to start a chat!</p>
            </div>`;
        return;
    }

    list.innerHTML = chatDogIds.map(dogId => {
        const dog = simulatedDogs.find(d => d.id === dogId);
        if (!dog) return '';
        const msgs = state.chats[dogId];
        const lastMsg = msgs[msgs.length - 1];
        const timeStr = new Date(lastMsg.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        return `
            <div class="chat-item" onclick="openConversation('${dogId}')">
                <div class="dog-avatar avatar-${(simulatedDogs.indexOf(dog) % 8) + 1}">${dog.name.charAt(0)}</div>
                <div class="chat-preview">
                    <div class="chat-name">${dog.name}</div>
                    <div class="chat-last">${lastMsg.text}</div>
                </div>
                <div class="chat-time">${timeStr}</div>
            </div>`;
    }).join('');
}

function openConversation(dogId) {
    const dog = simulatedDogs.find(d => d.id === dogId);
    if (!dog) return;

    state.currentChat = dogId;
    document.getElementById('convo-title').textContent = `${dog.name}'s Walker`;
    renderMessages(dogId);
    showScreen('screen-conversation');

    // Focus input
    setTimeout(() => document.getElementById('chat-input').focus(), 300);
}

function renderMessages(dogId) {
    const container = document.getElementById('convo-messages');
    const msgs = state.chats[dogId] || [];

    container.innerHTML = msgs.map(msg => `
        <div class="message ${msg.from === 'me' ? 'sent' : 'received'}">
            ${msg.text}
        </div>
    `).join('');

    container.scrollTop = container.scrollHeight;
}

function sendMessage() {
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (!text || !state.currentChat) return;

    if (!state.chats[state.currentChat]) {
        state.chats[state.currentChat] = [];
    }

    state.chats[state.currentChat].push({
        from: 'me',
        text,
        time: Date.now()
    });

    input.value = '';
    renderMessages(state.currentChat);
    save();

    // Simulate auto-reply
    const dog = simulatedDogs.find(d => d.id === state.currentChat);
    if (dog) {
        const replies = [
            `${dog.name} is so excited! See you at the park! 🐕`,
            `Sounds great! ${dog.name} loves making new friends!`,
            `We'll be at the usual spot in 5 minutes!`,
            `${dog.name} says woof! (That means yes!) 🐾`,
            `Perfect walking weather, isn't it?`,
            `${dog.name} is doing zoomies just thinking about it!`,
            `We usually go the long route - want to join?`,
        ];
        const reply = replies[Math.floor(Math.random() * replies.length)];

        setTimeout(() => {
            state.chats[state.currentChat].push({
                from: state.currentChat,
                text: reply,
                time: Date.now()
            });
            if (document.getElementById('screen-conversation').classList.contains('active')) {
                renderMessages(state.currentChat);
            }
            save();
        }, 1000 + Math.random() * 2000);
    }
}

// --- Settings ---
function showSettings() {
    if (state.myDog) {
        document.getElementById('settings-dog-info').textContent =
            `${state.myDog.name} - ${state.myDog.breed} (${capitalize(state.myDog.size)}, ${capitalize(state.myDog.energy)})`;
    }

    const slider = document.getElementById('range-slider');
    const display = document.getElementById('range-display');
    slider.value = state.range;
    display.textContent = `${state.range}m`;

    slider.addEventListener('input', () => {
        state.range = parseInt(slider.value);
        display.textContent = `${state.range}m`;
        save();
    });

    document.getElementById('btn-edit-dog').addEventListener('click', () => {
        showScreen('screen-setup');
        if (state.myDog) {
            document.getElementById('dog-name').value = state.myDog.name;
            document.getElementById('dog-breed').value = state.myDog.breed;
        }
    });

    document.getElementById('btn-reset').addEventListener('click', () => {
        if (confirm('Reset all data? This cannot be undone.')) {
            localStorage.removeItem('pawsout');
            location.reload();
        }
    });
}

// --- Simulate Status Changes ---
function simulateStatusChanges() {
    simulatedDogs.forEach(dog => {
        const rand = Math.random();
        if (rand < 0.15) {
            const statuses = ['home', 'getting-ready', 'walking'];
            const currentIdx = statuses.indexOf(dog.status);
            // Usually progress forward: home -> getting-ready -> walking -> home
            dog.status = statuses[(currentIdx + 1) % 3];
        }
    });
    renderNearbyDogs();
    renderFavorites();
}

// --- Helpers ---
function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.replace(/-/g, ' ').slice(1);
}

// --- Geolocation ---
function requestLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                state.location = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            },
            () => { /* Location denied - still works with simulated data */ },
            { enableHighAccuracy: true }
        );
    }
}

// --- Init ---
document.addEventListener('DOMContentLoaded', () => {
    load();
    initSetup();

    if (state.myDog) {
        initDashboard();
        showScreen('screen-dashboard');
    } else {
        showScreen('screen-setup');
    }

    requestLocation();
});
