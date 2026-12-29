import MapScene from './scenes/MapScene.js';
import BattleScene from './scenes/BattleScene.js';

// 全域遊戲資料（存檔結構）
window.GameState = {
  player: {
    name: '定緁',
    level: 1,
    hp: 100,
    maxHp: 100,
    atk: 20,
    exp: 0,
    expToNext: 50,
    gold: 0,
    inventory: {
      potion_hp: 3,   // 初始 3 個神奇繃帶
      red_battery: 0  // 解謎關鍵道具
    },
    defeatedMonsters: [] // 記錄已擊敗的怪物 ID
  },
  data: {
    monsters: [],
    items: {},
    dialogues: {}
  }
};

// 讀取 localStorage 存檔
const savedData = localStorage.getItem('banban_rpg_save');
if (savedData) {
  try {
    const parsed = JSON.parse(savedData);
    window.GameState.player = { ...window.GameState.player, ...parsed };
  } catch (e) {
    console.warn('存檔讀取失敗，使用預設進度', e);
  }
}

// 儲存進度
window.saveGame = () => {
  localStorage.setItem('banban_rpg_save', JSON.stringify(window.GameState.player));
  window.showDialogue('✅ 遊戲進度已經安全儲存囉！');
};

// 更新頂部狀態列 UI
window.updateStatsUI = () => {
  const p = window.GameState.player;
  document.getElementById('player-stats').innerText =
    `Lv.${p.level} | HP: ${p.hp}/${p.maxHp} | EXP: ${p.exp}/${p.expToNext} | 繃帶:${p.inventory.potion_hp}`;
};

// 繁體中文大字體對話框控制
window.showDialogue = (text) => {
  const box = document.getElementById('dialogue-box');
  document.getElementById('dialogue-text').innerText = text;
  box.style.display = 'block';
};
window.hideDialogue = () => {
  document.getElementById('dialogue-box').style.display = 'none';
};

// Web Speech API 繁體中文語音朗讀
window.speakText = (text) => {
  if (!('speechSynthesis' in window)) {
    alert('這個瀏覽器不支援語音朗讀功能');
    return;
  }
  window.speechSynthesis.cancel(); // 停止上一句
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'zh-TW';
  utter.rate = 0.9; // 稍微放慢語速，適合 6 歲小孩聽辨
  window.speechSynthesis.speak(utter);
};

// 啟動 Phaser 遊戲引擎
async function startGame() {
  // 預先載入 JSON 資料
  const [monsters, items, dialogues] = await Promise.all([
    fetch('./data/monsters.json').then(r => r.json()),
    fetch('./data/items.json').then(r => r.json()),
    fetch('./data/dialogues.json').then(r => r.json())
  ]);
  window.GameState.data = { monsters, items, dialogues };
  window.updateStatsUI();

  const config = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: 1024,
    height: 600,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    backgroundColor: '#1e293b',
    scene: [MapScene, BattleScene]
  };

  new Phaser.Game(config);
}

startGame();