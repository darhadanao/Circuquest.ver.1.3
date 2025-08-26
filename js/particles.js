class ParticleSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.isActive = false;
    this.lastTime = 0;
    
    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());
  }
  
  resizeCanvas() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.canvas.width = rect.width;
    this.canvas.height = rect.height;
  }
  
  createParticles(x, y, count = 15) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 4,
        vy: -Math.random() * 6 - 2,
        life: 1.0,
        decay: 0.02 + Math.random() * 0.03,
        size: 3 + Math.random() * 4,
        color: `hsl(${45 + Math.random() * 30}, 100%, ${60 + Math.random() * 20}%)`
      });
    }
    this.isActive = true;
    this.animate();
  }
  
  animate(currentTime = 0) {
    if (!this.isActive) return;
    
    const deltaTime = currentTime - this.lastTime;
    this.lastTime = currentTime;
    
    // パーティクル更新
    this.particles = this.particles.filter(particle => {
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.vy += 0.1; // 重力
      particle.life -= particle.decay;
      
      return particle.life > 0;
    });
    
    // 描画
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    this.particles.forEach(particle => {
      this.ctx.save();
      this.ctx.globalAlpha = particle.life;
      this.ctx.fillStyle = particle.color;
      this.ctx.beginPath();
      this.ctx.arc(particle.x, particle.y, particle.size * particle.life, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
    });
    
    // パーティクルが残っている場合は継続
    if (this.particles.length > 0) {
      requestAnimationFrame((time) => this.animate(time));
    } else {
      this.isActive = false;
    }
  }
  
  stop() {
    this.isActive = false;
    this.particles = [];
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }
}

// グローバルインスタンス
let particleSystem = null;

// 初期化関数
function initParticleSystem() {
  const canvas = document.getElementById('particlesCanvas');
  if (canvas) {
    particleSystem = new ParticleSystem(canvas);
  }
}

// XP獲得時のパーティクル効果
function triggerXpParticles() {
  if (particleSystem) {
    const heroAvatar = document.getElementById('heroAvatar');
    if (heroAvatar) {
      const rect = heroAvatar.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      particleSystem.createParticles(x, y, 20);
    }
  }
}

// レベルアップ時のパーティクル効果
function triggerLevelupParticles() {
  if (particleSystem) {
    const heroAvatar = document.getElementById('heroAvatar');
    if (heroAvatar) {
      const rect = heroAvatar.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      particleSystem.createParticles(x, y, 30);
    }
  }
}
