let mvpData = [];
let activeList = []; // [{id, deathTime, coords}]
let currentMvpId = null;

// ==== Carrega os dados e a lista salva ====
fetch('data.json')
  .then(res => res.json())
  .then(data => {
      mvpData = data;

      const savedActive = localStorage.getItem('activeList');
      if (savedActive) activeList = JSON.parse(savedActive);

      updateAllLists();
      startTimerUpdate();
  })
  .catch(err => console.error('Erro ao carregar JSON:', err));

function saveData() {
    localStorage.setItem('activeList', JSON.stringify(activeList));
}

// ==== Renderização ====
function renderMVPs(list, containerId, isActiveList) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';

    list.forEach(mvp => {
        const card = document.createElement('div');
        card.className = 'mvp-card';
        if (isActiveList) card.classList.add('active');

        // GIF e nome
        card.innerHTML = `
            <img src="${mvp.image}" alt="${mvp.name}" class="mvp-gif">
            <h3>${mvp.name}</h3>
            <p>Mapa: ${mvp.map}</p>
        `;

        // Timer (se ativo)
        const timerEl = document.createElement('span');
        timerEl.className = 'timer';
        if (isActiveList) {
            const activeInfo = activeList.find(a => a.id === mvp.id);
            updateTimerDisplay(timerEl, mvp, activeInfo.deathTime);
        } else {
            timerEl.textContent = '-';
        }
        card.appendChild(timerEl);

        // Botão Morreu agora (lista normal)
        if (!isActiveList) {
            const btn = document.createElement('button');
            btn.textContent = "Morreu agora";
            btn.onclick = () => addToActive(mvp.id);
            card.appendChild(btn);
        }

        // Mini mapa com marcador (se tiver coords)
        const mapContainer = document.createElement('div');
        mapContainer.className = 'map-thumb-container';
        mapContainer.innerHTML = `<img src="${mvp.map_thumbnail}">`;

        const activeInfo = activeList.find(a => a.id === mvp.id);
        if (activeInfo && activeInfo.coords) {
            const marker = document.createElement('div');
            marker.className = 'map-marker';
            marker.style.top = `${activeInfo.coords.y}%`;
            marker.style.left = `${activeInfo.coords.x}%`;
            mapContainer.appendChild(marker);
        }
        card.appendChild(mapContainer);

        // Botão deletar (lista ativa)
        // Botão deletar (lista ativa)
        if (isActiveList) {
            const delBtn = document.createElement('button');
            delBtn.className = 'delete-btn';
            delBtn.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" 
                    width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
                <path d="M5.5 5.5A.5.5 0 0 1 6 5h4a.5.5 0 0 1 .5.5V6h-5v-.5z"/>
                <path fill-rule="evenodd" d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 
                2H5a2 2 0 0 1-2-2V4H2.5a1 1 0 0 1 0-2H5a1 1 0 0 1 
                1-1h4a1 1 0 0 1 1 1h2.5a1 1 0 0 1 1 1z"/>
                </svg>
            `;
            delBtn.onclick = () => removeFromActive(mvp.id);
            card.appendChild(delBtn);
}


        container.appendChild(card);
    });
}

function updateAllLists() {
    const activeMVPs = mvpData.filter(mvp => activeList.some(a => a.id === mvp.id));
    const otherMVPs = mvpData.filter(mvp => !activeList.some(a => a.id === mvp.id));

    renderMVPs(activeMVPs, 'activeMVPs', true);
    renderMVPs(otherMVPs, 'allMVPs', false);
}

// ==== Adicionar e remover ====
function addToActive(mvpId) {
    currentMvpId = mvpId;
    openMapModal(mvpId);
}

function removeFromActive(mvpId) {
    activeList = activeList.filter(a => a.id !== mvpId);
    saveData();
    updateAllLists();
}

// ==== Modal ====
function openMapModal(mvpId) {
    const mvp = mvpData.find(m => m.id === mvpId);
    const mapImage = document.getElementById('mapImage');
    mapImage.src = mvp.map_thumbnail;
    mapImage.onclick = (event) => selectCoordinates(event, mapImage);
    document.getElementById('mapModal').style.display = 'block';
}

function closeModal() {
    document.getElementById('mapModal').style.display = 'none';
}

function selectCoordinates(event, img) {
    const rect = img.getBoundingClientRect();
    const x = (((event.clientX - rect.left) / rect.width) * 100).toFixed(2);
    const y = (((event.clientY - rect.top) / rect.height) * 100).toFixed(2);
    const existing = activeList.find(a => a.id === currentMvpId);
    if (existing) {
        existing.coords = { x, y };
    } else {
        activeList.push({
            id: currentMvpId,
            deathTime: Date.now(),
            coords: { x, y }
        });
    }
}

document.getElementById('confirmDeath').addEventListener('click', () => {
    const existing = activeList.find(a => a.id === currentMvpId);
    if (!existing) {
        const mvp = mvpData.find(m => m.id === currentMvpId);
        activeList.push({
            id: currentMvpId,
            deathTime: Date.now(),
            coords: {}
        });
    }
    saveData();
    closeModal();
    updateAllLists();
});

document.getElementById('closeModal').addEventListener('click', closeModal);

// ==== Timer ====
function updateTimerDisplay(el, mvp, deathTime) {
    const respawnMs = mvp.respawn_minutes * 60 * 1000;
    const diff = respawnMs - (Date.now() - deathTime);
    if (diff <= 0) {
        el.textContent = 'Pronto!';
        el.className = 'timer green';
        return;
    }
    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    el.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    if (minutes > 10) el.className = 'timer green';
    else if (minutes > 5) el.className = 'timer yellow';
    else el.className = 'timer red';
}

function startTimerUpdate() {
    setInterval(() => {
        updateAllLists();
    }, 1000);
}
