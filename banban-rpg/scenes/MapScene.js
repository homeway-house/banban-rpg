export default class MapScene extends Phaser.Scene {
  constructor() {
    super('MapScene');
  }

  create() {
    // 隱藏戰鬥面板
    document.getElementById('battle-menu').style.display = 'none';
    window.updateStatsUI();

    // 繪製測試地板格線（幼兒園大廳）
    const graphics = this.add.graphics();
    graphics.fillStyle(0x334155, 1);
    graphics.fillRect(0, 0, 1024, 600);
    graphics.lineStyle(2, 0x475569, 0.5);
    for (let x = 0; x <= 1024; x += 64) graphics.lineBetween(x, 0, x, 600);
    for (let y = 0; y <= 600; y += 64) graphics.lineBetween(0, y, 1024, y);

    // 區域標題
    this.add.text(512, 30, '斑斑幼兒園：1F 大廳（點擊地板移動）', {
      fontSize: '26px', color: '#e2e8f0', fontStyle: 'bold'
    }).setOrigin(0.5);

    // 玩家角色（藍色方塊，後續可替換為雲端圖片）
    this.player = this.add.rectangle(180, 340, 48, 48, 0x38bdf8).setStrokeStyle(3, 0xffffff);
    this.playerLabel = this.add.text(180, 300, '主角', { fontSize: '18px', color: '#ffffff' }).setOrigin(0.5);

    // 目標位置（用於點擊移動）
    this.targetPos = { x: this.player.x, y: this.player.y };

    // 互動目標 1：左邊發電機（中文解謎機關）
    this.generator = this.add.rectangle(260, 150, 72, 72, 0xf59e0b).setStrokeStyle(3, 0xfef08a);
    this.add.text(260, 95, '左邊發電機', { fontSize: '20px', color: '#fef08a', fontStyle: 'bold' }).setOrigin(0.5);
    this.generator.setInteractive().on('pointerdown', (pointer) => {
      pointer.event.stopPropagation();
      const hasBattery = window.GameState.player.inventory.red_battery > 0;
      const d = window.GameState.data.dialogues;
      if (hasBattery) {
        window.showDialogue(d.generator_success);
      } else {
        window.showDialogue(d.generator_no_battery);
      }
    });

    // 互動目標 2：大個子喬許（Jumbo Josh）
    const joshDefeated = window.GameState.player.defeatedMonsters.includes('jumbo_josh');
    if (!joshDefeated) {
      this.josh = this.add.rectangle(760, 320, 84, 84, 0x2ecc71).setStrokeStyle(4, 0xffffff);
      this.add.text(760, 255, '大個子喬許\n(Jumbo Josh)', {
        fontSize: '20px', color: '#86efac', align: 'center', fontStyle: 'bold'
      }).setOrigin(0.5);

      this.josh.setInteractive().on('pointerdown', (pointer) => {
        pointer.event.stopPropagation();
        this.scene.start('BattleScene', { monsterId: 'jumbo_josh' });
      });
    } else {
      this.add.text(760, 320, '✅ 已擊敗喬許', { fontSize: '22px', color: '#86efac' }).setOrigin(0.5);
    }

    // 點擊地圖地板移動
    this.input.on('pointerdown', (pointer) => {
      this.targetPos.x = Phaser.Math.Clamp(pointer.x, 40, 984);
      this.targetPos.y = Phaser.Math.Clamp(pointer.y, 80, 560);
    });

    // 首次進入顯示提示
    window.showDialogue(window.GameState.data.dialogues.intro);
  }

  update(time, delta) {
    // 平滑移動至點擊目標位置
    const speed = 260 * (delta / 1000);
    const dx = this.targetPos.x - this.player.x;
    const dy = this.targetPos.y - this.player.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 4) {
      this.player.x += (dx / dist) * speed;
      this.player.y += (dy / dist) * speed;
      this.playerLabel.setPosition(this.player.x, this.player.y - 40);
    }
  }
}