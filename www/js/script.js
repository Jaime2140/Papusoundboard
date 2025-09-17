const DEBUG_MODE = false;
const DEVICE_READY_TIMEOUT = 5000;
const defaultSounds = [
    { id: 1, name: "Ardilla", file: "Ardilla.mp3", category: "animals", image: "img/ardilla-bg.jpg" },
    { id: 2, name: "Chiniese", file: "Chiniese.mp3", category: "instruments", image: "img/China-bg.jpg" },
    { id: 3, name: "Vine", file: "Vine.mp3", category: "effects", image: "img/Vine-bg.jpg" },
    { id: 4, name: "Balacera", file: "Balacera.mp3", category: "custom", image: "img/Moai-bg.jpg" },
];

let sounds = [];
let activeAudio = null;
let currentCategory = 'all';
let currentSearch = '';
let media = null;
let isCordova = false;
let deviceReady = false;

document.addEventListener('DOMContentLoaded', function() {
    logDebug('DOM completamente cargado');
    checkCordova();
    initApp();
});

function checkCordova() {
    isCordova = !!(window.cordova || window.Cordova || window.PhoneGap || window.phonegap);
    logDebug('Cordova detectado: ' + isCordova);
    
    if (isCordova) {
        logDebug('Esperando evento deviceready...');
        document.getElementById('loadingSubtext').textContent = 'Esperando dispositivo...';
        
        const readyTimeout = setTimeout(function() {
            if (!deviceReady) {
                logDebug('Timeout de deviceready, continuando...');
                deviceReady = true;
                onDeviceReady();
            }
        }, DEVICE_READY_TIMEOUT);
        
        document.addEventListener('deviceready', function() {
            clearTimeout(readyTimeout);
            logDebug('deviceready recibido');
            deviceReady = true;
            onDeviceReady();
        }, false);
    } else {
        logDebug('Ejecutando en navegador, simulando deviceready');
        setTimeout(function() {
            deviceReady = true;
            onDeviceReady();
        }, 1000);
    }
}

function onDeviceReady() {
    logDebug('Dispositivo listo, mostrando aplicación');
    document.getElementById('loadingText').textContent = '¡Aplicación lista!';
    document.getElementById('loadingSubtext').textContent = 'Cargando interfaz...';
    
    setTimeout(function() {
        document.getElementById('loading').style.display = 'none';
        document.getElementById('appContent').style.display = 'block';
        
        if (DEBUG_MODE) {
            document.getElementById('debugInfo').style.display = 'block';
            updateDebugInfo();
        }
        
        initEventListeners();
        
        if (isCordova) {
            requestAudioPermissions();
        }
    }, 500);
}

function initApp() {
    logDebug('Inicializando aplicación');
    const storedSounds = localStorage.getItem('userSounds');
    const userSounds = storedSounds ? JSON.parse(storedSounds) : [];
    
    sounds = [...defaultSounds, ...userSounds];
    renderSounds();
}

function requestAudioPermissions() {
    if (device.platform === 'Android') {
        const permissions = cordova.plugins.permissions;
        
        permissions.requestPermissions([
            permissions.RECORD_AUDIO,
            permissions.MODIFY_AUDIO_SETTINGS
        ], function(success) {
            console.log('Permissions granted');
            showToast('Permisos de audio concedidos', 'success');
        }, function(error) {
            console.log('Permissions error: ', error);
            showToast('Error con permisos de audio', 'error');
        });
    }
}

function initEventListeners() {
    document.getElementById('uploadBtn').addEventListener('click', function() {
        document.getElementById('modalFileInput').value = '';
        document.getElementById('soundName').value = '';
        document.getElementById('soundImage').value = '';
        
        const modal = new bootstrap.Modal(document.getElementById('uploadModal'));
        modal.show();
    });

    document.getElementById('confirmUpload').addEventListener('click', handleFileUpload);

    document.getElementById('searchInput').addEventListener('input', function(e) {
        currentSearch = e.target.value.toLowerCase();
        renderSounds();
    });

    document.getElementById('clearSearch').addEventListener('click', function() {
        document.getElementById('searchInput').value = '';
        currentSearch = '';
        renderSounds();
    });

    document.querySelectorAll('.category-badge').forEach(badge => {
        badge.addEventListener('click', function() {
            currentCategory = this.getAttribute('data-category');
            renderSounds();
        });
    });


    document.getElementById('volumeControl').addEventListener('input', function(e) {
        if (activeAudio) {
            activeAudio.volume = e.target.value;
        }
        if (media) {
            media.setVolume(e.target.value);
        }
    });

    document.getElementById('stopAllBtn').addEventListener('click', function() {
        stopAllSounds();
    });
}

function renderSounds() {
    const grid = document.getElementById('soundsGrid');
    grid.innerHTML = '';

    const filteredSounds = sounds.filter(sound => {
        const matchesCategory = currentCategory === 'all' || sound.category === currentCategory;
        const matchesSearch = sound.name.toLowerCase().includes(currentSearch);
        return matchesCategory && matchesSearch;
    });

    if (filteredSounds.length === 0) {
        grid.innerHTML = `
            <div class="col-12 text-center py-5">
                <i class="fas fa-music fa-3x mb-3 text-muted"></i>
                <p class="text-muted">No se encontraron sonidos</p>
            </div>
        `;
        return;
    }

    filteredSounds.forEach(sound => {
        const col = document.createElement('div');
        col.className = 'col-6 col-md-4 col-lg-3';
        
        // Determinar la imagen del botón según la categoría
        let buttonImage = "img/button.png";
        const hasBgImage = sound.image && sound.image !== "";

        if (hasBgImage) {
            if (sound.category === "effects") {
                buttonImage = "img/button-effects.png";
            } else if (sound.category === "animals") {
                buttonImage = "img/button-animals.png";
            } else if (sound.category === "instruments") {
                buttonImage = "img/button-instruments.png";
            } else if (sound.category === "custom") {
                buttonImage = "img/button-custom.png";
            }
        } else {
            if (sound.category === "effects") {
                buttonImage = "img/button-effects-full.png";
            } else if (sound.category === "animals") {
                buttonImage = "img/button-animals-full.png";
            } else if (sound.category === "instruments") {
                buttonImage = "img/button-instruments-full.png";
            } else if (sound.category === "custom") {
                buttonImage = "img/button-custom-full.png";
            }
        }
        
        const itemClass = hasBgImage ? "sound-item" : "sound-item no-bg-image";
        
        col.innerHTML = `
            <div class="${itemClass}" data-sound="${sound.file}" data-id="${sound.id}">
                ${hasBgImage ? `<img src="${sound.image}" class="sound-bg-image" alt="${sound.name}">` : ''}
                <div class="sound-btn-overlay">
                    <img src="${buttonImage}" alt="${sound.name}">
                </div>
                <p class="sound-name">${sound.name}</p>
            </div>
        `;

        col.querySelector('.sound-item').addEventListener('click', () => playSound(sound));
        grid.appendChild(col);
    });
}

function getCategoryColor(category) {
    const colors = {
        'effects': 'primary',
        'animals': 'success',
        'instruments': 'warning',
        'custom': 'danger'
    };
    return colors[category] || 'secondary';
}

function playSound(sound) {
    logDebug('Intentando reproducir: ' + sound.name);
    
    stopAllSounds();
    
    if (isCordova && deviceReady) {
        playWithCordovaMedia(sound);
    } else {
        playWithHTML5(sound);
    }
}

function playWithCordovaMedia(sound) {
    try {
        logDebug('Intentando reproducir con Cordova Media');
        const soundPath = '/android_asset/www/sounds/' + sound.file;
        
        media = new Media(soundPath, 
            function() {
                logDebug('Audio reproducido correctamente con Cordova Media');
                media.release();
                media = null;
            },
            function(err) {
                logDebug('Error con Cordova Media: ' + JSON.stringify(err));
                playWithHTML5(sound);
            }
        );
        
        media.setVolume(document.getElementById('volumeControl').value);
        
        media.play();
        
    } catch (error) {
        logDebug('Error al usar Cordova Media: ' + error);
        playWithHTML5(sound);
    }
}

function playWithHTML5(sound) {
    try {
        logDebug('Intentando reproducir con HTML5 Audio');
        activeAudio = new Audio('sounds/' + sound.file);
        activeAudio.volume = document.getElementById('volumeControl').value;
        
        activeAudio.play().catch(e => {
            logDebug('Error al reproducir con HTML5: ' + e);
            showToast('No se pudo reproducir el sonido', 'error');
        });
        
        activeAudio.onended = function() {
            logDebug('Audio HTML5 finalizado');
            activeAudio = null;
        };
        
    } catch (error) {
        logDebug('Error crítico con HTML5 Audio: ' + error);
        showToast('Error al reproducir sonido', 'error');
    }
}

function stopAllSounds() {
    if (activeAudio) {
        activeAudio.pause();
        activeAudio.currentTime = 0;
        activeAudio = null;
        logDebug('Audio HTML5 detenido');
    }
    
    if (media) {
        media.stop();
        media.release();
        media = null;
        logDebug('Media Cordova detenido');
    }
}

function logDebug(message) {
    if (DEBUG_MODE) {
        console.log('DEBUG: ' + message);
        updateDebugInfo(message);
    }
}

function updateDebugInfo(lastMessage) {
    const debugInfo = document.getElementById('debugInfo');
    if (debugInfo) {
        let info = `Cordova: ${isCordova} | Ready: ${deviceReady}`;
        if (lastMessage) {
            info += `<br>Último: ${lastMessage}`;
        }
        debugInfo.innerHTML = info;
    }
}

function handleFileUpload() {
    const fileInput = document.getElementById('modalFileInput');
    const nameInput = document.getElementById('soundName').value || 'Nuevo sonido';
    const categoryInput = document.getElementById('soundCategory').value;
    const imageInput = document.getElementById('soundImage');
    
    if (fileInput.files.length === 0) {
        showToast('Selecciona al menos un archivo de audio', 'warning');
        return;
    }
    
    // Procesar la imagen si se ha seleccionado una
    let imagePath = "";
    if (imageInput.files.length > 0) {
        const imageFile = imageInput.files[0];
        imagePath = "img/uploads/" + imageFile.name;
        
        // En una aplicación real, aquí guardarías el archivo de imagen
        // Por ahora, solo guardamos la ruta
    }
    
    const newSound = {
        id: Date.now(),
        name: nameInput,
        file: fileInput.files[0].name,
        category: categoryInput,
        image: imagePath
    };
    
    const storedSounds = localStorage.getItem('userSounds');
    const userSounds = storedSounds ? JSON.parse(storedSounds) : [];
    userSounds.push(newSound);
    localStorage.setItem('userSounds', JSON.stringify(userSounds));
    
    sounds.push(newSound);
    renderSounds();
    
    bootstrap.Modal.getInstance(document.getElementById('uploadModal')).hide();
    document.getElementById('modalFileInput').value = '';
    document.getElementById('soundName').value = '';
    document.getElementById('soundImage').value = '';
    document.getElementById('soundCategory').value = 'custom';
    
    showToast('Sonido agregado correctamente', 'success');
}

function showToast(message, type = 'info') {
    const toastContainer = document.querySelector('.toast-container');
    const toastId = 'toast-' + Date.now();
    
    const toastEl = document.createElement('div');
    toastEl.className = `toast align-items-center text-white bg-${type === 'error' ? 'danger' : type} border-0`;
    toastEl.setAttribute('role', 'alert');
    toastEl.setAttribute('aria-live', 'assertive');
    toastEl.setAttribute('aria-atomic', 'true');
    toastEl.id = toastId;
    
    toastEl.innerHTML = `
        <div class="d-flex">
            <div class="toast-body">
                ${message}
            </div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
        </div>
    `;
    
    toastContainer.appendChild(toastEl);
    
    const toast = new bootstrap.Toast(toastEl, {
        delay: 3000
    });
    toast.show();
    
    toastEl.addEventListener('hidden.bs.toast', function() {
        toastEl.remove();
    });
}