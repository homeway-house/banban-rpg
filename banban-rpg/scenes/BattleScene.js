export default class BattleScene extends Phaser.Scene {
  constructor() {
    super('BattleScene');
  }

  init(data) {
    // 複製怪物資料以免直接修改原始 JSON
    const raw = window.GameState.data.monsters.find(m => m.id === data.monsterId);
    this.monster = JSON.parse(JSON.stringify(raw));
    this.turn = 'player';
    this.isChargingBigAttack = false; // 怪物是否正在蓄力大招
    this.isPlayerDefending = false;   // 玩家本回合是否防禦
  }

  preload() {
    // 若 JSON 有設定雲端圖片 URL，則在此預先載入
    if (this.monster.image_url) {
      this.load.image(this.monster.id, this.monster.image_url);
    }
  }

  create() {
    window.hideDialogue();
    document.getElementById('battle-menu').style.display = 'flex';
    window.updateStatsUI();

    // 戰鬥背景
    this.add.rectangle(512, 300, 1024, 600, 0x0f172a);

    // 怪物圖像（若無雲端圖片則用色塊佔位）
    if (this.monster.image_url && this.textures.exists(this.monster.id)) {
      this.monsterSprite = this.add.image(512, 230, this.monster.id).setScale(0.8);
    } else {
      this.monsterSprite = this.add.rectangle(512, 230, 150, 150, Phaser.Display.Color.HexStringToColor(this.monster.color).color)
        .setStrokeStyle(5, 0xffffff);
    }

    // 怪物名稱與 HP 顯示
    this.add.text(512, 100, `${this.monster.name_zh} (${this.monster.name_en})`, {
      fontSize: '30px', color: '#fef08a', fontStyle: 'bold'
    }).setOrigin(0.5);
    this.monsterHpText = this.add.text(512, 138, `HP: ${this.monster.hp}/${this.monster.maxHp}`, {
      fontSize: '24px', color: '#f87171', fontStyle: 'bold'
    }).setOrigin(0.5);

    this.setLog(`遭遇了 ${this.monster.name_zh}！請選擇你的行動！`);

    // 綁定大按鈕事件
    document.getElementById('btn-atk').onclick = () => this.playerAction('attack');
    document.getElementById('btn-skill').onclick = () => this.playerAction('skill');
    document.getElementById('btn-def').onclick = () => this.playerAction('defend');
    document.getElementById('btn-item').onclick = () => this.playerAction('item');
  }

  setLog(text) {
    document.getElementById('battle-log-text').innerText = text;
  }

  setButtonsEnabled(enabled) {
    ['btn-atk', 'btn-skill', 'btn-def', 'btn-item'].forEach(id => {
      document.getElementById(id).disabled = !enabled;
    });
  }

  playerAction(type) {
    if (this.turn !== 'player') return;
    const p = window.GameState.player;
    this.isPlayerDefending = false;
    this.setButtonsEnabled(false);

    if (type === 'attack') {
      const dmg = p.atk + Math.floor(Math.random() * 6);
      this.monster.hp = Math.max(0, this.monster.hp - dmg);
      this.setLog(`你攻擊了 ${this.monster.name_zh}，造成 ${dmg} 點傷害！`);
    } else if (type === 'skill') {
      const dmg = Math.floor(p.atk * 1.5);
      this.monster.hp = Math.max(0, this.monster.hp - dmg);
      this.setLog(`你使用「強光手電筒」照射怪物，造成 ${dmg} 點傷害！`);
    } else if (type === 'defend') {
      this.isPlayerDefending = true;
      this.setLog(`你舉起雙手進入「防禦」狀態！`);
    } else if (type === 'item') {
      if (p.inventory.potion_hp > 0) {
        p.inventory.potion_hp--;
        p.hp = Math.min(p.maxHp, p.hp + 50);
        this.setLog(`你使用了「神奇繃帶」，恢復了 50 點生命值！`);
      } else {
        this.setLog(`沒有繃帶了！請選擇其他行動。`);
        this.setButtonsEnabled(true);
        return;
      }
    }

    window.updateStatsUI();
    this.monsterHpText.setText(`HP: ${this.monster.hp}/${this.monster.maxHp}`);

    // 檢查怪物是否被打敗
    if (this.monster.hp <= 0) {
      this.handleVictory();
      return;
    }

    // 換敵方回合
    this.turn = 'enemy';
    this.time.delayedCall(1200, () => this.enemyTurn());
  }

  enemyTurn() {
    const p = window.GameState.player;

    if (this.isChargingBigAttack) {
      // 發動大招！
      const skill = this.monster.skills[0];
      let dmg = Math.floor(this.monster.atk * skill.damage_multiplier);
      if (this.isPlayerDefending) {
        dmg = Math.floor(dmg * 0.25); // 防禦成功，大幅減傷
        this.setLog(`防禦成功！你只受到 ${dmg} 點傷害！`);
      } else {
        this.setLog(`糟糕！沒有防禦，受到了 ${dmg} 點重擊！`);
      }
      p.hp = Math.max(0, p.hp - dmg);
      this.isChargingBigAttack = false;
    } else {
      // 50% 機率蓄力大招，顯示中文預警
      if (Math.random() < 0.5 && this.monster.skills.length > 0) {
        this.isChargingBigAttack = true;
        this.setLog(this.monster.skills[0].warning_text);
      } else {
        let dmg = this.monster.atk;
        if (this.isPlayerDefending) dmg = Math.floor(dmg * 0.4);
        p.hp = Math.max(0, p.hp - dmg);
        this.setLog(`${this.monster.name_zh} 揮拳攻擊，你受到 ${dmg} 點傷害！`);
      }
    }

    window.updateStatsUI();

    if (p.hp <= 0) {
      this.setLog('你被打倒了！即將返回大廳重新挑戰...');
      p.hp = p.maxHp;
      this.time.delayedCall(2000, () => this.scene.start('MapScene'));
      return;
    }

    this.turn = 'player';
    this.setButtonsEnabled(true);
  }

  handleVictory() {
    const p = window.GameState.player;
    p.exp += this.monster.exp;
    p.gold += this.monster.gold;
    p.inventory.red_battery = (p.inventory.red_battery || 0) + 1;
    if (!p.defeatedMonsters.includes(this.monster.id)) {
      p.defeatedMonsters.push(this.monster.id);
    }

    let msg = `🎉 勝利！獲得 ${this.monster.exp} 經驗值與【紅色電池】！`;
    if (p.exp >= p.expToNext) {
      p.level++;
      p.exp -= p.expToNext;
      p.expToNext = Math.floor(p.expToNext * 1.4);
      p.maxHp += 20;
      p.hp = p.maxHp;
      p.atk += 5;
      msg += ` 升到了 Lv.${p.level}！`;
    }

    this.setLog(msg);
    window.updateStatsUI();
    window.saveGame(); // 勝利自動存檔

    this.time.delayedCall(2500, () => this.scene.start('MapScene'));
  }
}