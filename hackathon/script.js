document.addEventListener('DOMContentLoaded', () => {
    
    // ==========================================================================
    // 模組 0：深色 / 淺色 (Daywalker) 主題切換系統
    // ==========================================================================
    const themeBtn = document.getElementById('btn-theme');
    const themeIcon = themeBtn.querySelector('i');
    
    // 從瀏覽器的 localStorage 讀取使用者先前的設定，若無則預設為 'dark' 模式
    let currentTheme = localStorage.getItem('theme') || 'dark';
    
    // 將主題設定寫入 HTML 根節點的 data-theme 屬性，觸發 CSS 變數切換
    document.documentElement.setAttribute('data-theme', currentTheme);
    updateThemeIcon(currentTheme);

    // 綁定右下角切換按鈕的點擊事件
    themeBtn.addEventListener('click', () => {
        // 切換邏輯：若是 dark 就換 light，反之亦然
        currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        // 更新 DOM 屬性與儲存至 localStorage
        document.documentElement.setAttribute('data-theme', currentTheme);
        localStorage.setItem('theme', currentTheme);
        updateThemeIcon(currentTheme);
        
        // 切換時播放短促音效
        if (audioCtx) playBeep(1000, 'sine', 0.05);
    });

    // 根據當前主題更新按鈕的圖示 (月亮 / 太陽)
    function updateThemeIcon(theme) {
        if (theme === 'light') {
            themeIcon.className = 'fa-solid fa-moon';
        } else {
            themeIcon.className = 'fa-solid fa-sun';
        }
    }


    // ==========================================================================
    // 模組 1：科技感音效系統 (Web Audio API)
    // 利用瀏覽器原生 API 產生合成音 (Oscillator)，無須載入外部 MP3 檔案
    // ==========================================================================
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    let audioCtx = null;

    // 初始化音訊環境 (因為瀏覽器安全性規定，必須由使用者觸發互動後才能播放聲音)
    function initAudio() {
        if (!audioCtx) audioCtx = new AudioContext();
        // 若狀態被暫停，則喚醒它
        if (audioCtx.state === 'suspended') audioCtx.resume();
    }

    // 播放簡短的嗶聲 (Beep)
    // freq: 頻率(高低音), type: 波型(sine 正弦波/square 方波), duration: 長度
    function playBeep(freq = 800, type = 'sine', duration = 0.1) {
        if (!audioCtx) return;
        
        const osc = audioCtx.createOscillator(); // 建立振盪器 (發聲源)
        const gainNode = audioCtx.createGain();  // 建立音量控制節點
        
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        
        // 設定音量漸弱，避免聲音突然斷掉產生爆音 (Clicking noise)
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
        
        // 串聯節點：發聲源 -> 音量控制 -> 喇叭輸出
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
    }

    // 環境背景音 (Drone)：模擬深夜電腦機房的低頻嗡嗡聲
    let droneOsc = null;
    function toggleAmbientDrone(start) {
        if (!audioCtx) return;
        
        if (start && !droneOsc) {
            droneOsc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            
            droneOsc.type = 'sawtooth';   // 鋸齒波，聲音較有機械感
            droneOsc.frequency.value = 55; // 55Hz 非常低的頻率
            gain.gain.value = 0.02;        // 音量極小，避免吵雜
            
            droneOsc.connect(gain);
            gain.connect(audioCtx.destination);
            droneOsc.start();
        } else if (!start && droneOsc) {
            droneOsc.stop();
            droneOsc = null;
        }
    }

    // 監聽網頁上的「第一次點擊」，用來解鎖 AudioContext
    document.addEventListener('click', initAudio, { once: true });
    
    // 為所有互動按鈕自動綁定點擊音效
    document.querySelectorAll('button, .action-btn, .floating-theme-btn').forEach(btn => {
        btn.addEventListener('click', () => playBeep(1200, 'square', 0.05));
    });


    // ==========================================================================
    // 模組 2：基礎 UI 綁定與時鐘更新
    // ==========================================================================
    
    // 每秒更新頂部的電子時鐘
    setInterval(() => {
        const now = new Date();
        const hours = now.getHours().toString().padStart(2, '0');
        const minutes = now.getMinutes().toString().padStart(2, '0');
        document.getElementById('real-time-clock').innerHTML = `<i class="fa-regular fa-clock"></i> ${hours}:${minutes}`;
    }, 1000);

    // 取得畫面上主要的 DOM 元素
    const searchInput = document.getElementById('search-input');
    const visualizer = document.getElementById('audio-visualizer');
    const btnSubmit = document.getElementById('btn-submit');
    const chatSection = document.getElementById('chat-section');
    const chatLog = document.getElementById('chat-log');
    const resultsSection = document.getElementById('results-section');
    const cardsContainer = document.getElementById('cards-container');


    // ==========================================================================
    // 模組 3：私人秘境收藏夾 (The Vault) 與 彈出式地圖資訊 (Modal)
    // ==========================================================================
    
    let vaultData = []; // 儲存使用者收藏的地點資料
    
    const btnVault = document.getElementById('btn-vault');
    const closeVault = document.getElementById('close-vault');
    const vaultSidebar = document.getElementById('vault-sidebar');
    const vaultContent = document.getElementById('vault-content');
    const vaultCount = document.getElementById('vault-count');

    const detailModal = document.getElementById('detail-modal');
    const closeModalBtn = document.getElementById('close-modal');
    const modalBody = document.getElementById('modal-body');
    const mapContainer = document.getElementById('map-container');

    // 打開/關閉右側收藏夾
    btnVault.addEventListener('click', () => {
        vaultSidebar.classList.add('open');
        playBeep(600, 'triangle', 0.1);
    });
    closeVault.addEventListener('click', () => {
        vaultSidebar.classList.remove('open');
    });

    // 將地點加入收藏
    function addToVault(item) {
        // 檢查是否已經收藏過
        if (!vaultData.find(v => v.name === item.name)) {
            vaultData.push(item);
            vaultCount.innerText = vaultData.length;
            updateVaultUI(); // 更新側邊欄畫面
            playBeep(1500, 'sine', 0.2); // 成功音效
        } else {
            alert("這個地點已經在您的收藏夾中了！");
        }
    }

    // 渲染右側收藏夾的 HTML 清單
    function updateVaultUI() {
        if (vaultData.length === 0) return;
        vaultContent.innerHTML = '';
        vaultData.forEach(item => {
            const div = document.createElement('div');
            div.classList.add('vault-item');
            div.innerHTML = `<h5>${item.name}</h5><p>${item.tags.join(' ')}</p>`;
            
            // 點擊收藏清單的項目時，也會彈出詳細資訊 Modal
            div.addEventListener('click', () => showModal(item));
            vaultContent.appendChild(div);
        });
    }

    // 打開詳細資訊 Modal，並初始化 Leaflet 駭客地圖
    function showModal(item) {
        if (audioCtx) playBeep(900, 'sine', 0.1); // 開啟音效
        
        // 計算 AI 綜合評分 (將陣列中的分數加總平均)
        const avgScore = (item.aiScores.reduce((a, b) => a + b, 0) / item.aiScores.length).toFixed(1);

        // 注入文字資訊
        modalBody.innerHTML = `
            <h3>${item.name}</h3>
            <div class="modal-info-line">
                <i class="fa-solid fa-location-dot"></i> <span>${item.address || '隱藏座標 (僅限現場探索)'}</span>
            </div>
            <div class="modal-info-line">
                <i class="fa-regular fa-clock"></i> <span>${item.hours || '深夜時段不定時開放'}</span>
            </div>
            <div class="modal-info-line">
                <i class="fa-solid fa-star"></i> <span>AI 綜合推薦指數: <strong>${avgScore}</strong> / 10</span>
            </div>
            <div class="modal-info-line">
                <i class="fa-brands fa-google"></i> <span>Google 評論數: ${item.reviews} 則 (反指標認證)</span>
            </div>
            <div class="modal-quote">" ${item.quote} "</div>
        `;
        
        detailModal.classList.remove('hidden');

        // 處理駭客地圖顯示 (利用 Leaflet.js 套件)
        if (item.lat && item.lng) {
            mapContainer.style.display = 'block';
            
            // 設定一個短延遲，確保 Modal 的展開動畫結束後再渲染地圖，否則地圖大小會跑版
            setTimeout(() => {
                // 如果地圖尚未被實例化，則初始化它
                if (!window.hackerMap) {
                    // 將視角定位至該店家的經緯度，縮放級別為 16
                    window.hackerMap = L.map('map-container').setView([item.lat, item.lng], 16);
                    
                    // 串接 CartoDB 提供的「暗黑無字版 (Dark Matter)」地圖圖層
                    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
                        attribution: '&copy; OpenStreetMap & CartoDB',
                        subdomains: 'abcd',
                        maxZoom: 20
                    }).addTo(window.hackerMap);
                    
                    // 在地圖上放置一個自訂顏色的圓點標記
                    window.hackerMarker = L.circleMarker([item.lat, item.lng], {
                        color: '#ff007f', // 邊框顏色 (霓虹粉)
                        fillColor: '#b026ff', // 填充顏色 (賽博紫)
                        fillOpacity: 0.8,
                        radius: 8
                    }).addTo(window.hackerMap);
                } else {
                    // 如果地圖已經存在，只要移動視角並更新標記的位置即可
                    window.hackerMap.setView([item.lat, item.lng], 16);
                    window.hackerMarker.setLatLng([item.lat, item.lng]);
                    // 強制地圖重新計算大小
                    window.hackerMap.invalidateSize(); 
                }
            }, 200); 
        } else {
            // 如果沒有經緯度資料，則隱藏地圖區塊
            mapContainer.style.display = 'none';
        }
    }

    // 關閉 Modal 的邏輯 (點擊 X 或點擊背景空白處)
    closeModalBtn.addEventListener('click', () => detailModal.classList.add('hidden'));
    detailModal.addEventListener('click', (e) => {
        if (e.target === detailModal) detailModal.classList.add('hidden');
    });


    // ==========================================================================
    // 模組 4：多模態輸入 (語音辨識 & 圖片上傳)
    // ==========================================================================
    
    // --- 語音辨識 (Web Speech API) ---
    const btnVoice = document.getElementById('btn-voice');
    let recognition;

    // 檢查瀏覽器是否支援語音辨識
    if ('webkitSpeechRecognition' in window) {
        recognition = new webkitSpeechRecognition();
        recognition.continuous = false;   // 講完一段話就自動停止
        recognition.interimResults = false; // 不需要即時回傳片段結果
        recognition.lang = 'zh-TW';       // 設定辨識語言為台灣中文

        // 開始錄音時的 UI 變化
        recognition.onstart = function() {
            btnVoice.classList.add('recording'); // 麥克風圖示加上跳動效果
            searchInput.classList.add('hidden'); // 隱藏文字輸入框
            visualizer.classList.remove('hidden'); // 顯示動態彩色聲紋波浪
        };

        // 語音辨識成功回傳結果
        recognition.onresult = function(event) {
            const transcript = event.results[0][0].transcript; // 取得辨識出的文字
            searchInput.value = transcript;
            resetVoiceUI();
            triggerSearchProcess(transcript, 'text'); // 將文字送入後端流程
        };

        // 辨識失敗時
        recognition.onerror = function() {
            resetVoiceUI();
            searchInput.placeholder = "語音辨識失敗，請重試。";
        };
        
        // 錄音結束
        recognition.onend = function() { 
            resetVoiceUI(); 
        };
    } else {
        // 如果瀏覽器不支援，則隱藏麥克風按鈕
        btnVoice.style.display = 'none';
    }

    // 恢復語音辨識完成後的 UI 狀態
    function resetVoiceUI() {
        btnVoice.classList.remove('recording');
        visualizer.classList.add('hidden');
        searchInput.classList.remove('hidden');
        searchInput.placeholder = "輸入關鍵字、貼上圖片...";
    }

    btnVoice.addEventListener('click', () => { 
        if (recognition) recognition.start(); 
    });

    // --- 圖片上傳功能 ---
    const btnImage = document.getElementById('btn-image');
    const imageUpload = document.getElementById('image-upload');

    // 點擊圖片按鈕時，觸發隱藏的 input[type="file"]
    btnImage.addEventListener('click', () => imageUpload.click());
    
    imageUpload.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            // 利用 FileReader 將圖片轉為 Base64 格式，方便前端直接預覽
            const reader = new FileReader();
            reader.onload = function(e) {
                // 將圖片資料送入核心搜尋流程
                triggerSearchProcess("【圖片分析請求】已上傳氛圍圖片", 'image', e.target.result);
            }
            reader.readAsDataURL(file);
        }
    });


    // ==========================================================================
    // 模組 5：核心對答搜尋流程與終端機特效 (AI Agent Workflow)
    // ==========================================================================
    
    // 綁定送出按鈕、Enter 鍵與快捷標籤的事件
    btnSubmit.addEventListener('click', () => {
        if (searchInput.value.trim() !== "") {
            triggerSearchProcess(searchInput.value, 'text');
            searchInput.value = "";
        }
    });

    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && searchInput.value.trim() !== "") {
            triggerSearchProcess(searchInput.value, 'text');
            searchInput.value = "";
        }
    });

    document.querySelectorAll('.tag').forEach(btn => {
        btn.addEventListener('click', (e) => {
            // 優先讀取 data-query 屬性，若無則讀取按鈕文字
            triggerSearchProcess(e.target.dataset.query || e.target.innerText, 'text');
        });
    });

    /**
     * 打字機特效函數 (附帶防抖音效機制)
     * @param {string} text - 要輸出的完整文字
     * @param {HTMLElement} element - 要掛載文字的 DOM 元素
     * @param {function} callback - 打字結束後要執行的下一步
     */
    function typeWriterEffect(text, element, callback) {
        let i = 0;
        let lastBeepTime = 0; // 紀錄上次播放音效的時間，用於 Throttle (防抖)
        
        // 建立打字容器與閃爍游標
        element.innerHTML = '<span class="typing-text"></span><span class="cursor">_</span>';
        const textSpan = element.querySelector('.typing-text');

        function type() {
            if (i < text.length) {
                // 處理換行符號 (\n)
                if (text.charAt(i) === '\n') {
                    textSpan.innerHTML += '<br>';
                } else {
                    textSpan.innerHTML += text.charAt(i);
                }
                i++;
                
                // Throttle：限制機械打字音效每 150 毫秒最多觸發一次
                // 避免在手機上密集觸發 AudioContext 造成爆音或卡頓
                const now = Date.now();
                if (now - lastBeepTime > 150) {
                    // 加入 Math.random 讓聲音不是每個字都發出，聽起來更有不規則的科技感
                    if (Math.random() > 0.4) playBeep(2500 + Math.random() * 500, 'sine', 0.01);
                    lastBeepTime = now;
                }
                
                chatLog.scrollTop = chatLog.scrollHeight; // 保持對話框始終滾動在最底部
                
                // 模擬不規則的打字速度 (30ms ~ 80ms)
                setTimeout(type, 30 + Math.random() * 50); 
            } else {
                // 打字結束，停止游標閃爍並隱藏
                element.querySelector('.cursor').style.animation = 'none';
                element.querySelector('.cursor').style.opacity = '0';
                
                // 等待 600ms 後執行下一步 (例如開啟終端機)
                if (callback) setTimeout(callback, 600);
            }
        }
        type(); // 啟動打字循環
    }

    /**
     * 觸發搜尋主流程
     * @param {string} query - 使用者輸入的文字
     * @param {string} type - 輸入類型 ('text' 或 'image')
     * @param {string} imgData - 圖片 Base64 網址 (可選)
     */
    function triggerSearchProcess(query, type, imgData = null) {
        initAudio(); // 確保音效解鎖
        
        // 顯示對話區，隱藏之前的結果
        chatSection.classList.remove('hidden');
        resultsSection.classList.add('hidden');
        chatLog.innerHTML = ''; 
        
        // 步驟 1：渲染使用者的訊息泡泡
        const userMsg = document.createElement('div');
        userMsg.classList.add('message', 'msg-user');
        if (type === 'image') {
            userMsg.innerHTML = `${query}<br><img src="${imgData}" alt="Uploaded">`;
        } else {
            userMsg.innerText = query;
        }
        chatLog.appendChild(userMsg);

        // 步驟 2：準備 AI 導航員的回覆
        setTimeout(() => {
            const aiMsg = document.createElement('div');
            aiMsg.classList.add('message', 'msg-ai');
            chatLog.appendChild(aiMsg);

            let aiResponseText = "";
            
            // 簡單的關鍵字路由邏輯，模擬 AI 的語意判斷
            if (type === 'image') {
                aiResponseText = "已接收視覺數據。正在解析影像特徵...\n偵測到『低光源、私密、都會邊緣』元素。\n正在為您過濾過度擁擠的主流商圈，定位隱密座標中...";
            } else {
                if (query.includes("戶外") || query.includes("寧靜")) {
                    aiResponseText = "收到。正在幫您尋找遠離喧囂的露天庇護所，同步比對當下氣象與即時人流數據...";
                } else if (query.includes("微醺") || query.includes("不想分享")) {
                    aiResponseText = "了解。深夜的靈魂需要低調的角落。正在搜尋無招牌、反指標的深夜避難所...";
                } else {
                    aiResponseText = `指令「${query}」已確認。\n啟動非主流場域演算法，為您比對符合此氛圍的專屬秘境...`;
                }
            }

            // 執行打字機效果，完成後呼叫終端機過場
            typeWriterEffect(aiResponseText, aiMsg, () => {
                runTerminalSimulation();
            });

        }, 500); // 延遲 0.5 秒假裝 AI 在思考
    }

    // 步驟 3：運行終端機數據爬蟲過場特效
    function runTerminalSimulation() {
        const terminal = document.getElementById('terminal-loader');
        const termBody = document.getElementById('terminal-body');
        terminal.classList.remove('hidden');
        termBody.innerHTML = '';

        // 模擬後端處理流程的假日誌清單
        const logs = [
            `> 初始化爬蟲腳本...`,
            `> 擷取最新環境變數：時間、天氣...`,
            `> 搜尋 Dcard/PTT 關鍵字：#不想分享 #怕爆紅...`,
            `> 發現 1450 筆社群碎片。`,
            `> 啟動非主流過濾器：排除 Google 評論 > 1000 之主流地點...`,
            `> 啟動 AI 語意分析與情緒權重比對...`,
            `> 運算完成。正在為您渲染隱藏場域...`
        ];

        let i = 0;
        const interval = setInterval(() => {
            if (i < logs.length) {
                // 逐行產生日誌文字
                const line = document.createElement('div');
                line.className = 'terminal-line';
                line.innerText = logs[i];
                termBody.appendChild(line);
                
                playBeep(2000 + (Math.random() * 500), 'square', 0.03); // 發出處理資料的音效
                i++;
                termBody.scrollTop = termBody.scrollHeight; // 保持滾動在最下面
            } else {
                clearInterval(interval);
                
                // 結束後隱藏終端機，啟動背景嗡嗡聲，並渲染結果卡片
                setTimeout(() => {
                    terminal.classList.add('hidden');
                    toggleAmbientDrone(true); 
                    renderResults();
                }, 800);
            }
        }, 400); // 每 400 毫秒跳出一行
    }


    // ==========================================================================
    // 模組 6：渲染最終結果與 Chart.js 雷達圖
    // ==========================================================================
    function renderResults() {
        resultsSection.classList.remove('hidden');
        cardsContainer.innerHTML = ''; // 清空舊資料

        // 模擬後端回傳的推薦地點 JSON 結構
        const mockData = [
            {
                name: "無名巷弄夜咖啡",
                vibe: "寧靜, 老闆很有個性",
                quote: "這間真的是怕爆紅，拜託大家不要來佔位子...",
                tags: ["#深夜咖啡", "#不想分享", "#適合獨處"],
                reviews: 124,
                aiScores: [9, 8, 3, 9, 8],
                address: "台北市中山區赤峰街隱密巷弄內",
                hours: "22:00 - 04:00 (週三公休)",
                lat: 25.0560, lng: 121.5200 // 用於駭客地圖的真實經緯度
            },
            {
                name: "23 號地下避難所",
                vibe: "微醺, 賽博龐克, 工業風",
                quote: "氣氛超讚，隱藏在洗衣店後面的神秘空間。",
                tags: ["#半夜微醺", "#巷弄小店", "#室內空間"],
                reviews: 280,
                aiScores: [8, 9, 5, 8, 10],
                address: "台北市大安區文昌街23號B1",
                hours: "20:00 - 02:00",
                lat: 25.0310, lng: 121.5540
            },
            {
                name: "橋下秘境深夜麵攤",
                vibe: "熱鬧, 在地人宵夜",
                quote: "只有在地人知道的宵夜秘境，凌晨兩點才開。",
                tags: ["#宵夜秘境", "#私藏愛店", "#戶外空間"],
                reviews: 450,
                aiScores: [6, 7, 8, 8, 9],
                address: "台北市中正區新生高架橋下某段",
                hours: "02:00 - 06:00",
                lat: 25.0420, lng: 121.5300
            }
        ];

        mockData.forEach((item, index) => {
            const card = document.createElement('div');
            card.className = 'place-card';
            // 利用 CSS animation-delay 製造卡片依序出現的瀑布流動畫效果
            card.style.animation = `fadeIn 0.5s ease ${index * 0.2}s backwards`;

            // 將陣列 tags 轉換為 HTML 結構
            const tagsHtml = item.tags.map(tag => `<span class="card-tag">${tag}</span>`).join('');
            
            // 給每個 canvas 獨立的 ID 供 Chart.js 綁定
            const canvasId = `chart-${index}`;

            // 組裝卡片的 HTML
            card.innerHTML = `
                <div class="anti-mainstream-badge">私藏推薦</div>
                <h4>${item.name}</h4>
                <p class="vibe-text"><i class="fa-solid fa-sparkles"></i> ${item.vibe}</p>
                
                <div class="chart-container">
                    <canvas id="${canvasId}"></canvas>
                </div>
                
                <div class="ai-quote">" ${item.quote} "</div>
                <div class="card-tags">${tagsHtml}</div>
                <div style="font-size: 0.8rem; color: #ffaa00; margin-bottom: 10px;">
                    <i class="fa-brands fa-google"></i> 評論數: ${item.reviews} (反指標認證)
                </div>
                
                <button class="btn-save-vault" data-index="${index}">
                    <i class="fa-solid fa-lock"></i> 存入 Vault
                </button>
            `;
            
            // 綁定「整張卡片」的點擊事件 (展開詳細資訊 Modal)
            card.addEventListener('click', () => { showModal(item); });
            
            // 綁定「存入 Vault 按鈕」的事件
            card.querySelector('.btn-save-vault').addEventListener('click', (e) => { 
                e.stopPropagation(); // 【重要】阻止事件冒泡，避免點擊按鈕時同時觸發上方的卡片點擊事件
                addToVault(item); 
            });

            cardsContainer.appendChild(card);

            // 初始化 Chart.js 雷達圖
            const ctx = document.getElementById(canvasId).getContext('2d');
            new Chart(ctx, {
                type: 'radar',
                data: {
                    labels: ['隱密性', '氛圍感', '擁擠度', '體驗品質', '深夜匹配'],
                    datasets: [{
                        data: item.aiScores,
                        backgroundColor: 'rgba(0, 102, 204, 0.15)', // 面積半透明填充
                        borderColor: '#0066cc',                       // 線條顏色
                        pointBackgroundColor: '#8250df',              // 頂點顏色
                        pointBorderColor: '#fff',
                        borderWidth: 1.5,
                        pointRadius: 3
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false, // 允許圖表不按照原本比例，填滿容器高度
                    scales: {
                        r: {
                            min: 0, 
                            max: 10,
                            ticks: { display: false }, // 隱藏蜘蛛網狀圖上的數值標籤以保持簡潔
                            grid: { color: 'rgba(136, 148, 160, 0.3)' }, // 網格線顏色 (兼顧深淺色模式)
                            pointLabels: { 
                                color: '#8b949e', 
                                font: { size: 10, family: "'Noto Sans TC', sans-serif" } 
                            },
                            angleLines: { color: 'rgba(136, 148, 160, 0.3)' }
                        }
                    },
                    plugins: { 
                        legend: { display: false },  // 隱藏圖例 (Legend)
                        tooltip: { enabled: false }  // 隱藏滑鼠懸停提示 (Tooltip)
                    }
                }
            });
        });

        // 畫面自動平滑捲動到結果區塊的起點
        resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
});