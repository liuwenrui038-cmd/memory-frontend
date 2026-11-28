<script setup>
import { useMemoryWorkspace } from '../memoryWorkspace'

const { openEditor } = useMemoryWorkspace()
</script>

<template>
  <div class="home-page">
    <section class="home-hero">
      <div class="home-copy">
        <p class="home-eyebrow">A PERSONAL ARCHIVE</p>

        <h1>收集让生活<br />发光的碎片。</h1>

        <p class="home-description">
          那些读过的书、看过的电影、听过的音乐，
          以及曾经触动过你的瞬间。
        </p>

        <div class="home-actions">
          <router-link to="/memories" class="home-action home-action-primary">
            <span>01</span>
            <span>回顾收藏</span>
            <span class="action-arrow">↗</span>
          </router-link>

          <button type="button" class="home-action home-action-secondary" @click="openEditor()">
            <span>02</span>
            <span>新增记录</span>
            <span class="action-arrow">↗</span>
          </button>
        </div>

      </div>

      <div class="home-art">
        <div class="art-moon"></div>
        <div class="art-mountain-back"></div>
        <div class="art-mountain"></div>
        <div class="art-arch"></div>
        <span class="art-caption">A PLACE OF YOUR OWN</span>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home-page {
  min-height: 100%;
  padding: 56px 7%;
  box-sizing: border-box;
  color: var(--color-text);
}

.home-eyebrow {
   font-size: 10px;
  letter-spacing: 4px;
  color: var(--color-text-secondary);
  margin-bottom: 32px;
  text-transform: uppercase;
}


.home-hero {
  max-width: 1120px;
  min-height: 640px;
  margin: 10px auto 0;
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  align-items: center;
  gap: 32px;
}


.home-hero h1 {
  font-family: Georgia, "Songti SC", serif;
  font-size: clamp(42px, 4.5vw, 68px);
  line-height: 1.4;
  font-weight: 400;
  letter-spacing: 0;
  white-space: nowrap;
  margin: 0 0 28px;
  color: var(--color-text);
}


.home-copy {
  position: relative;
  z-index: 2;
  padding: 30px 0 30px 12px;
  min-width: 0;
}


.home-description {
  max-width: 380px;
  font-size: 15px;
  line-height: 2;
  color: var(--color-text-secondary);
}


.home-art {
  position: relative;
  min-height: 470px;
  overflow: hidden;
  background:
    radial-gradient(ellipse at 70% 25%, var(--color-sidebar) 0%, transparent 28%),
    linear-gradient(145deg, var(--color-sidebar) 0%, var(--color-sidebar) 48%, var(--color-divider) 100%);
  border-radius: 46% 46% 3px 3px;
  transform: rotate(2deg);
}

.art-moon {
  position: absolute;
  width: 100px;
  height: 100px;
  top: 48px;
  right: 52px;
  border-radius: 50%;
  background: var(--color-divider);
}

.art-mountain {
  position: absolute;
  width: 140%;
  height: 240px;
  left: -20%;
  bottom: -45px;
  background: linear-gradient(
    160deg,
    var(--color-control-soft) 0%,
    var(--color-text-secondary) 100%
  );
  border-radius: 50% 50% 0 0;
  transform: rotate(-8deg);
}

.art-mountain-back {
  position: absolute;
  width: 120%;
  height: 190px;
  left: -10%;
  bottom: 85px;
  background: var(--color-control-soft);
  clip-path: polygon(
    0 75%, 22% 35%, 38% 58%,
    60% 12%, 78% 48%, 100% 28%,
    100% 100%, 0 100%
  );
}


.art-arch {
  position: absolute;
  width: 150px;
  height: 250px;
  left: 50%;
  bottom: 0;
  transform: translateX(-50%);
  border: 18px solid var(--color-sidebar);
  border-bottom: 0;
  border-radius: 100px 100px 0 0;
  box-sizing: border-box;
}

.art-caption {
  position: absolute;
  left: 22px;
  top: 22px;
  font-size: 9px;
  letter-spacing: 2px;
  color: var(--color-text-secondary);
}


.home-actions {
  display: flex;
  flex-direction: column;
  margin-top: 42px;
  max-width: 360px;
  border-top: 1px solid var(--color-divider);
}

.home-action {
  display: grid;
  grid-template-columns: 38px 1fr 20px;
  align-items: center;
  gap: 10px;
  padding: 20px 4px;
  text-decoration: none;
  color: var(--color-text);
  border-bottom: 1px solid var(--color-divider);
  transition: padding 0.25s ease, background 0.25s ease;
}

.home-action span:first-child {
  font-size: 11px;
  color: var(--color-text-secondary);
}

.home-action span:nth-child(2) {
  font-size: 14px;
  letter-spacing: 2px;
}

.action-arrow {
  font-size: 18px;
  text-align: right;
}

.home-action:hover {
  padding-left: 12px;
  background: var(--color-interactive);
}

.home-action-primary {
  margin-top: 0;
}

.home-action-secondary {
  border: 0;
  border-bottom: 1px solid var(--color-divider);
  background: transparent;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

</style>
