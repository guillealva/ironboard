
"use client";

import React, { useRef, useEffect, useState, useCallback } from 'react';

const CANVAS_WIDTH = 600;
const CANVAS_HEIGHT = 200;
const GROUND_Y = CANVAS_HEIGHT - 30;

// Player (Warrior)
const PLAYER_BASE_WIDTH = 32; // Increased size
const PLAYER_BASE_HEIGHT = 42; // Increased size

// --- Human Skin ---
const PLAYER_COLOR_BODY_HUMAN = '#607D8B'; // Steel blue-grey
const PLAYER_COLOR_ARMOR_DETAIL_HUMAN = '#78909C'; // Lighter steel
const PLAYER_COLOR_HEAD_HUMAN = '#FFCCBC'; // Flesh tone
const PLAYER_COLOR_HELMET_HUMAN = '#546E7A'; // Darker steel
const PLAYER_COLOR_HELMET_PLUME_HUMAN = '#C62828'; // Red plume
const PLAYER_COLOR_LEGS_HUMAN = '#455A64'; // Dark grey for pants/boots
const PLAYER_COLOR_SWORD_BLADE_HUMAN = '#B0BEC5'; // Silver for sword
const PLAYER_COLOR_SWORD_HILT_HUMAN = '#6D4C41'; // Brown for hilt
const PLAYER_COLOR_SHIELD_HUMAN = '#8D6E63'; // Wooden brown for shield
const PLAYER_COLOR_SHIELD_BOSS_HUMAN = '#BDBDBD'; // Metal boss

// --- Dwarf Skin ---
const PLAYER_COLOR_BODY_DWARF = '#5D4037'; // Dark brown for armor
const PLAYER_COLOR_ARMOR_DETAIL_DWARF = '#6D4C41'; // Slightly lighter brown
const PLAYER_COLOR_HEAD_DWARF = '#FFCCBC'; // Flesh tone
const PLAYER_COLOR_HELMET_DWARF = '#455A64'; // Dark grey helmet
const PLAYER_COLOR_BEARD_DWARF = '#D2691E'; // Orange-brown beard
const PLAYER_COLOR_LEGS_DWARF = '#3E2723'; // Very dark brown boots
const PLAYER_COLOR_AXE_BLADE_DWARF = '#9E9E9E'; // Grey axe blade
const PLAYER_COLOR_AXE_HANDLE_DWARF = '#8D6E63'; // Brown axe handle

// --- Elf Skin ---
const PLAYER_COLOR_BODY_ELF = '#A5D6A7'; // Light green tunic
const PLAYER_COLOR_ARMOR_DETAIL_ELF = '#81C784'; // Medium green accents
const PLAYER_COLOR_HEAD_ELF = '#FFE0B2'; // Lighter flesh tone
const PLAYER_COLOR_HAIR_ELF = '#BDB76B'; // Sandy blonde/light brown hair
const PLAYER_COLOR_LEGS_ELF = '#7CB342'; // Forest green leggings/boots
const PLAYER_COLOR_BOW_ELF = '#8D6E63'; // Brown bow
const PLAYER_COLOR_QUIVER_ELF = '#A1887F'; // Leather brown quiver

// --- Skaven Skin ---
const PLAYER_COLOR_BODY_SKAVEN = '#A1887F'; // Brownish fur
const PLAYER_COLOR_SNOUT_SKAVEN = '#D7CCC8'; // Lighter snout/paws
const PLAYER_COLOR_EARS_SKAVEN = '#795548'; // Darker brown for ears
const PLAYER_COLOR_TAIL_SKAVEN = '#8D6E63'; // Tail color
const PLAYER_COLOR_CLOTH_SKAVEN = '#5D4037'; // Ragged dark cloth
const PLAYER_COLOR_DAGGER_SKAVEN = '#9E9E9E'; // Rusty dagger blade


const JUMP_POWER = 10;
const GRAVITY = 0.5;
const playerXConstant = 50;

// Obstacles
const BASE_ORC_WIDTH = 36;
const BASE_ORC_HEIGHT = 44;
const ORC_COLOR_SKIN = '#4CAF50'; // Green
const ORC_COLOR_DARK_SKIN = '#388E3C'; // Darker Green
const ORC_COLOR_TUSK = '#FFF9C4'; // Off-white
const ORC_COLOR_CLOTH = '#795548'; // Brown
const ORC_COLOR_CLUB = '#A1887F'; // Greyish Brown

const AXE_WIDTH = 25;
const AXE_HEIGHT = 10;
const AXE_HANDLE_HEIGHT = 20;
const AXE_COLOR_BLADE = '#9E9E9E'; // Grey
const AXE_COLOR_HANDLE = '#795548'; // Brown
const AXE_MIN_Y = GROUND_Y - PLAYER_BASE_HEIGHT - AXE_HANDLE_HEIGHT - 20; // Adjusted for larger player
const AXE_MAX_Y = GROUND_Y - PLAYER_BASE_HEIGHT - AXE_HANDLE_HEIGHT - 60; // Adjusted for larger player

// Heart Item
const HEART_WIDTH = 20;
const HEART_HEIGHT = 18;
const HEART_COLOR = '#E53935'; // Red
const HEART_Y_OFFSET = 50; // How high above the ground it spawns

const OBSTACLE_SPAWN_INTERVAL_MIN = 70;
const OBSTACLE_SPAWN_INTERVAL_MAX = 140;
const MAX_GAME_SPEED = 12;

// Background
const MOON_COLOR = '#F5F5F5';
const STAR_COLOR = '#E0E0E0';
const STONE_COLOR_DARK = '#4A3B34'; // Darker brown-grey
const STONE_COLOR_LIGHT = '#6D5F5A'; // Lighter brown-grey
const STONE_SIZE = 15; // Slightly larger stones

type PlayerSkin = 'Human' | 'Dwarf' | 'Elf' | 'Skaven';
const skinOptions: PlayerSkin[] = ['Human', 'Dwarf', 'Elf', 'Skaven'];

interface Obstacle {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'orc' | 'axe' | 'heart';
}

interface Star {
  x: number;
  y: number;
  size: number;
}

interface SkinPreviewBox {
    skin: PlayerSkin;
    x: number;
    y: number;
    width: number; // Width of the preview image itself
    height: number; // Height of the preview image itself
    clickableWidth: number; // Full width for click, including text
    clickableHeight: number; // Full height for click, including text
}


// Helper to draw pixel-perfect rectangles
const drawPixelRect = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, color: string) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.max(1, Math.floor(width)), Math.max(1, Math.floor(height)));
};

const drawPlayer = (ctx: CanvasRenderingContext2D, drawAtX: number, currentY: number, skin: PlayerSkin) => {
  const pW = PLAYER_BASE_WIDTH;
  const pH = PLAYER_BASE_HEIGHT;

  // Common leg/body proportions (can be overridden per skin)
  let legHeight = pH * 0.4;
  let legY = currentY + pH - legHeight;
  let bodyHeight = pH * 0.5;
  let bodyY = currentY + pH * 0.1; // Small gap for neck or helmet bottom
  let headY = currentY;

  switch (skin) {
    case 'Human':
      // Legs
      drawPixelRect(ctx, drawAtX + 4, legY, 6, legHeight, PLAYER_COLOR_LEGS_HUMAN); // Left leg
      drawPixelRect(ctx, drawAtX + pW - 10, legY, 6, legHeight, PLAYER_COLOR_LEGS_HUMAN); // Right leg
      // Body
      drawPixelRect(ctx, drawAtX + 2, bodyY, pW - 4, bodyHeight, PLAYER_COLOR_BODY_HUMAN);
      drawPixelRect(ctx, drawAtX + 2, bodyY + bodyHeight * 0.4, pW - 4, 3, PLAYER_COLOR_ARMOR_DETAIL_HUMAN); // Belt
      // Head
      drawPixelRect(ctx, drawAtX + pW * 0.25, headY + 4, pW * 0.5, pH * 0.2, PLAYER_COLOR_HEAD_HUMAN); // Face
      drawPixelRect(ctx, drawAtX + pW * 0.25 - 2, headY, pW * 0.5 + 4, 5, PLAYER_COLOR_HELMET_HUMAN); // Helmet
      drawPixelRect(ctx, drawAtX + pW * 0.5 - 1, headY - 3, 3, 3, PLAYER_COLOR_HELMET_PLUME_HUMAN); // Plume base
      drawPixelRect(ctx, drawAtX + pW * 0.5 - 1, headY - 5, 3, 2, PLAYER_COLOR_HELMET_PLUME_HUMAN); // Plume tip
      // Arms & Equipment
      drawPixelRect(ctx, drawAtX + pW - 8, bodyY + bodyHeight * 0.2, 5, 10, PLAYER_COLOR_ARMOR_DETAIL_HUMAN); // Sword Arm
      drawPixelRect(ctx, drawAtX + pW - 4, bodyY + bodyHeight * 0.3, 8, 4, PLAYER_COLOR_SWORD_HILT_HUMAN); // Sword Hilt
      drawPixelRect(ctx, drawAtX + pW, bodyY + bodyHeight * 0.35 - 12, 4, 24, PLAYER_COLOR_SWORD_BLADE_HUMAN); // Sword Blade
      drawPixelRect(ctx, drawAtX, bodyY + bodyHeight * 0.2, 5, 10, PLAYER_COLOR_ARMOR_DETAIL_HUMAN); // Shield Arm
      drawPixelRect(ctx, drawAtX - 8, bodyY + bodyHeight * 0.1, 10, 16, PLAYER_COLOR_SHIELD_HUMAN); // Shield Body
      drawPixelRect(ctx, drawAtX - 5, bodyY + bodyHeight * 0.1 + 6, 4, 4, PLAYER_COLOR_SHIELD_BOSS_HUMAN); // Shield Boss
      break;

    case 'Dwarf':
      const dwarfHeight = pH - 4; // Dwarfs are shorter
      const dwarfYOffset = pH - dwarfHeight; // Adjust Y to keep feet on ground
      legHeight = dwarfHeight * 0.35;
      legY = currentY + dwarfYOffset + dwarfHeight - legHeight;
      bodyHeight = dwarfHeight * 0.5;
      bodyY = currentY + dwarfYOffset + dwarfHeight * 0.15;
      headY = currentY + dwarfYOffset;
      const beardHeight = dwarfHeight * 0.3;

      // Legs (stockier)
      drawPixelRect(ctx, drawAtX + 3, legY, 8, legHeight, PLAYER_COLOR_LEGS_DWARF);
      drawPixelRect(ctx, drawAtX + pW - 11, legY, 8, legHeight, PLAYER_COLOR_LEGS_DWARF);
      // Body (wider)
      drawPixelRect(ctx, drawAtX + 1, bodyY, pW - 2, bodyHeight, PLAYER_COLOR_BODY_DWARF);
      drawPixelRect(ctx, drawAtX + 1, bodyY + bodyHeight * 0.4, pW - 2, 4, PLAYER_COLOR_ARMOR_DETAIL_DWARF); // Belt
      // Head & Beard
      drawPixelRect(ctx, drawAtX + pW * 0.2, headY + 4, pW * 0.6, dwarfHeight * 0.25, PLAYER_COLOR_HEAD_DWARF); // Face
      drawPixelRect(ctx, drawAtX + pW * 0.15, headY, pW * 0.7, 6, PLAYER_COLOR_HELMET_DWARF); // Helmet
      drawPixelRect(ctx, drawAtX + pW * 0.2, headY + dwarfHeight * 0.25 + 2, pW * 0.6, beardHeight, PLAYER_COLOR_BEARD_DWARF); // Main beard
      drawPixelRect(ctx, drawAtX + pW * 0.3, headY + dwarfHeight * 0.25 + 2 + beardHeight -2, pW * 0.4, 2, PLAYER_COLOR_BEARD_DWARF); // Beard tip
      // Axe
      drawPixelRect(ctx, drawAtX + pW - 8, bodyY + bodyHeight * 0.1, 6, 12, PLAYER_COLOR_ARMOR_DETAIL_DWARF); // Axe Arm
      drawPixelRect(ctx, drawAtX + pW - 4, bodyY + bodyHeight * 0.2, 10, 5, PLAYER_COLOR_AXE_HANDLE_DWARF); // Axe Handle
      drawPixelRect(ctx, drawAtX + pW, bodyY + bodyHeight * 0.1, 6, 12, PLAYER_COLOR_AXE_BLADE_DWARF); // Axe Head Main
      drawPixelRect(ctx, drawAtX + pW + 2, bodyY + bodyHeight * 0.05, 2, 6, PLAYER_COLOR_AXE_BLADE_DWARF); // Axe Head Top Spike
      break;

    case 'Elf':
      const elfHeight = pH + 2; // Elves are taller
      legHeight = elfHeight * 0.45;
      legY = currentY + elfHeight - legHeight;
      bodyHeight = elfHeight * 0.45;
      bodyY = currentY + elfHeight * 0.1;
      headY = currentY;
      // Legs (slimmer)
      drawPixelRect(ctx, drawAtX + 6, legY, 4, legHeight, PLAYER_COLOR_LEGS_ELF);
      drawPixelRect(ctx, drawAtX + pW - 10, legY, 4, legHeight, PLAYER_COLOR_LEGS_ELF);
      // Body (slimmer)
      drawPixelRect(ctx, drawAtX + 4, bodyY, pW - 8, bodyHeight, PLAYER_COLOR_BODY_ELF);
      drawPixelRect(ctx, drawAtX + 4, bodyY + bodyHeight * 0.4, pW - 8, 2, PLAYER_COLOR_ARMOR_DETAIL_ELF); // Belt/Detail
      // Head & Hair
      drawPixelRect(ctx, drawAtX + pW * 0.3, headY + 3, pW * 0.4, elfHeight * 0.18, PLAYER_COLOR_HEAD_ELF); // Face
      drawPixelRect(ctx, drawAtX + pW * 0.25, headY, pW * 0.5, 4, PLAYER_COLOR_HAIR_ELF); // Hair top
      drawPixelRect(ctx, drawAtX + pW * 0.2, headY + 2, 3, 5, PLAYER_COLOR_HAIR_ELF); // Hair side
      drawPixelRect(ctx, drawAtX + pW * 0.75 -3, headY + 2, 3, 5, PLAYER_COLOR_HAIR_ELF); // Hair side
      // Pointy Ears
      drawPixelRect(ctx, drawAtX + pW * 0.2, headY + 2, 2, -3, PLAYER_COLOR_HEAD_ELF);
      drawPixelRect(ctx, drawAtX + pW * 0.8 -2, headY + 2, 2, -3, PLAYER_COLOR_HEAD_ELF);
      // Bow/Quiver (simplified)
      drawPixelRect(ctx, drawAtX + pW * 0.1, bodyY + bodyHeight * 0.1, 5, 15, PLAYER_COLOR_QUIVER_ELF); // Quiver on back
      drawPixelRect(ctx, drawAtX + pW * 0.12, bodyY, 2, 5, PLAYER_COLOR_BOW_ELF); // Part of Bow visible
      break;

    case 'Skaven':
      const skavenHeight = pH - 2; // Slightly hunched
      const skavenYOffset = pH - skavenHeight;
      legHeight = skavenHeight * 0.4;
      legY = currentY + skavenYOffset + skavenHeight - legHeight;
      bodyHeight = skavenHeight * 0.45;
      bodyY = currentY + skavenYOffset + skavenHeight * 0.15;
      headY = currentY + skavenYOffset;
      // Legs (digitigrade hint)
      drawPixelRect(ctx, drawAtX + 5, legY, 5, legHeight, PLAYER_COLOR_BODY_SKAVEN);
      drawPixelRect(ctx, drawAtX + pW - 10, legY, 5, legHeight, PLAYER_COLOR_BODY_SKAVEN);
      // Body
      drawPixelRect(ctx, drawAtX + 3, bodyY, pW - 6, bodyHeight, PLAYER_COLOR_BODY_SKAVEN); // Main fur
      drawPixelRect(ctx, drawAtX + pW * 0.3, bodyY + bodyHeight * 0.7, pW * 0.4, skavenHeight * 0.2, PLAYER_COLOR_CLOTH_SKAVEN); // Loincloth
      // Head
      drawPixelRect(ctx, drawAtX + pW * 0.2, headY + 4, pW * 0.6, skavenHeight * 0.25, PLAYER_COLOR_BODY_SKAVEN); // Head fur
      drawPixelRect(ctx, drawAtX + pW * 0.15, headY + 5, pW * 0.2, skavenHeight * 0.1, PLAYER_COLOR_SNOUT_SKAVEN); // Snout
      drawPixelRect(ctx, drawAtX + pW * 0.2, headY + 2, 3, 3, PLAYER_COLOR_EARS_SKAVEN); // Left Ear
      drawPixelRect(ctx, drawAtX + pW * 0.8 - 3, headY + 2, 3, 3, PLAYER_COLOR_EARS_SKAVEN); // Right Ear
      // Tail
      drawPixelRect(ctx, drawAtX - 3, bodyY + bodyHeight * 0.5, 5, 2, PLAYER_COLOR_TAIL_SKAVEN);
      drawPixelRect(ctx, drawAtX - 5, bodyY + bodyHeight * 0.6, 3, 2, PLAYER_COLOR_TAIL_SKAVEN);
      // Dagger
      drawPixelRect(ctx, drawAtX + pW - 5, bodyY + bodyHeight * 0.3, 6, 3, PLAYER_COLOR_DAGGER_SKAVEN); // Dagger hilt
      drawPixelRect(ctx, drawAtX + pW - 2, bodyY + bodyHeight * 0.3 - 8, 3, 10, PLAYER_COLOR_DAGGER_SKAVEN); // Dagger blade
      break;
  }
};

const drawObstacle = (ctx: CanvasRenderingContext2D, obstacle: Obstacle) => {
  if (obstacle.type === 'orc') {
    const currentOrcWidth = obstacle.width;
    const currentOrcHeight = obstacle.height;

    // Legs
    const legHeight = currentOrcHeight * 0.35;
    const legY = obstacle.y + currentOrcHeight - legHeight;
    drawPixelRect(ctx, obstacle.x + currentOrcWidth * 0.15, legY, currentOrcWidth * 0.25, legHeight, ORC_COLOR_DARK_SKIN);
    drawPixelRect(ctx, obstacle.x + currentOrcWidth * 0.60, legY, currentOrcWidth * 0.25, legHeight, ORC_COLOR_DARK_SKIN);

    // Body
    const bodyHeight = currentOrcHeight * 0.5;
    const bodyY = obstacle.y + currentOrcHeight * 0.15;
    drawPixelRect(ctx, obstacle.x + currentOrcWidth * 0.1, bodyY, currentOrcWidth * 0.8, bodyHeight, ORC_COLOR_SKIN);
    // Loincloth
    drawPixelRect(ctx, obstacle.x + currentOrcWidth * 0.25, bodyY + bodyHeight * 0.7, currentOrcWidth * 0.5, bodyHeight * 0.3, ORC_COLOR_CLOTH);

    // Head
    const headHeight = currentOrcHeight * 0.35;
    const headY = obstacle.y;
    const headWidth = currentOrcWidth * 0.7;
    drawPixelRect(ctx, obstacle.x + (currentOrcWidth - headWidth) / 2, headY, headWidth, headHeight, ORC_COLOR_SKIN);
    // Ears (pointy)
    drawPixelRect(ctx, obstacle.x + (currentOrcWidth - headWidth) / 2 - 3, headY, 2, headHeight * 0.2, ORC_COLOR_DARK_SKIN);
    drawPixelRect(ctx, obstacle.x + (currentOrcWidth + headWidth) / 2 + 1, headY, 2, headHeight * 0.2, ORC_COLOR_DARK_SKIN);
    // Face details (eyes, tusks)
    drawPixelRect(ctx, obstacle.x + (currentOrcWidth - headWidth) / 2 + 2, headY + headHeight * 0.6, 4, 4, ORC_COLOR_TUSK); // Left tusk
    drawPixelRect(ctx, obstacle.x + (currentOrcWidth + headWidth) / 2 - headWidth * 0.1 - 4, headY + headHeight * 0.6, 4, 4, ORC_COLOR_TUSK); // Right tusk
    drawPixelRect(ctx, obstacle.x + (currentOrcWidth - headWidth) / 2 + headWidth*0.25, headY + headHeight * 0.3, 3, 3, '#A30000'); // Red eyes
    drawPixelRect(ctx, obstacle.x + (currentOrcWidth + headWidth) / 2 - headWidth*0.25 -3, headY + headHeight * 0.3, 3, 3, '#A30000');

    // Club
    const clubHandleX = obstacle.x + currentOrcWidth * 0.7;
    const clubHandleY = bodyY + bodyHeight * 0.3;
    const clubHandleWidth = currentOrcWidth * 0.2;
    const clubHandleHeight = currentOrcHeight * 0.3;
    drawPixelRect(ctx, clubHandleX, clubHandleY, clubHandleWidth, clubHandleHeight, ORC_COLOR_CLUB); // Handle
    // Club head (larger, more menacing)
    drawPixelRect(ctx, clubHandleX - currentOrcWidth*0.1, clubHandleY - currentOrcHeight*0.2, clubHandleWidth + currentOrcWidth*0.2, currentOrcHeight * 0.25, ORC_COLOR_CLUB);

  } else if (obstacle.type === 'axe') {
    // Axe blade
    drawPixelRect(ctx, obstacle.x, obstacle.y, AXE_WIDTH, AXE_HEIGHT, AXE_COLOR_BLADE);
    // Axe handle (behind blade visually if axe is "flat" to the screen)
    drawPixelRect(ctx, obstacle.x + AXE_WIDTH / 2 - 2, obstacle.y, 4, AXE_HANDLE_HEIGHT, AXE_COLOR_HANDLE);
  } else if (obstacle.type === 'heart') {
    // Detailed pixel heart (example)
    const ox = obstacle.x;
    const oy = obstacle.y;
    const w = obstacle.width; // Use HEART_WIDTH
    const h = obstacle.height; // Use HEART_HEIGHT

    // Line 1 (top curves)
    drawPixelRect(ctx, ox + w * 0.20, oy, w * 0.20, h * 0.11, HEART_COLOR); // Top-left curve part 1
    drawPixelRect(ctx, ox + w * 0.60, oy, w * 0.20, h * 0.11, HEART_COLOR); // Top-right curve part 1
    // Line 2
    drawPixelRect(ctx, ox + w * 0.10, oy + h * 0.11, w * 0.35, h * 0.17, HEART_COLOR); // Top-left curve part 2
    drawPixelRect(ctx, ox + w * 0.55, oy + h * 0.11, w * 0.35, h * 0.17, HEART_COLOR); // Top-right curve part 2
    // Line 3 (widest part)
    drawPixelRect(ctx, ox + w * 0.05, oy + h * 0.28, w * 0.90, h * 0.17, HEART_COLOR);
    // Line 4
    drawPixelRect(ctx, ox + w * 0.05, oy + h * 0.45, w * 0.90, h * 0.17, HEART_COLOR);
    // Line 5
    drawPixelRect(ctx, ox + w * 0.10, oy + h * 0.62, w * 0.80, h * 0.11, HEART_COLOR);
    // Line 6
    drawPixelRect(ctx, ox + w * 0.20, oy + h * 0.73, w * 0.60, h * 0.11, HEART_COLOR);
    // Line 7
    drawPixelRect(ctx, ox + w * 0.30, oy + h * 0.84, w * 0.40, h * 0.10, HEART_COLOR);
    // Line 8 (bottom point)
    drawPixelRect(ctx, ox + w * 0.40, oy + h * 0.94, w * 0.20, h * 0.06, HEART_COLOR);
  }
};

const drawGround = (ctx: CanvasRenderingContext2D, offsetX: number) => {
  for (let x = -STONE_SIZE; x < CANVAS_WIDTH + STONE_SIZE; x += STONE_SIZE) {
    for (let y = GROUND_Y; y < CANVAS_HEIGHT; y += STONE_SIZE / 1.5) { // Overlap stones slightly
      const stoneColor = (Math.floor((x + offsetX) / STONE_SIZE) + Math.floor(y / (STONE_SIZE / 1.5))) % 2 === 0 ? STONE_COLOR_DARK : STONE_COLOR_LIGHT;
      // Add a row-specific offset for a more brick-like pattern
      const rowSpecificOffset = (Math.floor(y / (STONE_SIZE / 1.5))) % 2 === 0 ? 0 : STONE_SIZE / 2;
      drawPixelRect(ctx, (x + offsetX + rowSpecificOffset) % (CANVAS_WIDTH + STONE_SIZE * 2) - STONE_SIZE, y, STONE_SIZE, STONE_SIZE / 1.5, stoneColor);
    }
  }
};

const drawNightSky = (ctx: CanvasRenderingContext2D, starsArray: Star[]) => {
  // Simple crescent moon
  drawPixelRect(ctx, CANVAS_WIDTH - 70, 20, 20, 20, MOON_COLOR); // Full circle for moon
  drawPixelRect(ctx, CANVAS_WIDTH - 65, 20, 15, 20, '#000020'); // Dark part of moon to make crescent

  // Stars
  starsArray.forEach(star => {
    drawPixelRect(ctx, star.x, star.y, star.size, star.size, STAR_COLOR);
  });
};


const WarriorRunGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameLoopRef = useRef<number>();

  // State variables
  const [playerY, setPlayerY] = useState(GROUND_Y - PLAYER_BASE_HEIGHT);
  const [playerVelocityY, setPlayerVelocityY] = useState(0);
  const [isJumping, setIsJumping] = useState(false);
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameOver, setGameOver] = useState(true); // Start in game over/selection state
  const [gameSpeed, setGameSpeed] = useState(5);
  const [nextObstacleFrame, setNextObstacleFrame] = useState(0);
  const [frameCount, setFrameCount] = useState(0);
  const [stars, setStars] = useState<Star[]>([]);
  const [groundOffsetX, setGroundOffsetX] = useState(0);
  const [hasHeart, setHasHeart] = useState(false);
  const [isImmuneUntil, setIsImmuneUntil] = useState<number>(0); // Timestamp until which player is immune
  const [gameMessage, setGameMessage] = useState<string | null>(null);
  const [messageClearTime, setMessageClearTime] = useState<number>(0); // When to clear the game message
  const [selectedSkin, setSelectedSkin] = useState<PlayerSkin>('Human');


  // Refs for game loop
  const playerYRef = useRef(playerY);
  const playerVelocityYRef = useRef(playerVelocityY);
  const isJumpingRef = useRef(isJumping);
  const obstaclesRef = useRef(obstacles);
  const scoreRef = useRef(score);
  const gameSpeedRef = useRef(gameSpeed);
  const frameCountRef = useRef(frameCount);
  const nextObstacleFrameRef = useRef(nextObstacleFrame);
  const gameOverRef = useRef(gameOver);
  const groundOffsetXRef = useRef(groundOffsetX);
  const hasHeartRef = useRef(hasHeart);
  const isImmuneUntilRef = useRef(isImmuneUntil);
  const gameMessageRef = useRef(gameMessage);
  const messageClearTimeRef = useRef(messageClearTime);
  const highScoreRef = useRef(highScore);
  const selectedSkinRef = useRef(selectedSkin);
  const skinPreviewBoxes = useRef<SkinPreviewBox[]>([]);


  // Sync state to refs
  useEffect(() => { playerYRef.current = playerY; }, [playerY]);
  useEffect(() => { playerVelocityYRef.current = playerVelocityY; }, [playerVelocityY]);
  useEffect(() => { isJumpingRef.current = isJumping; }, [isJumping]);
  useEffect(() => { obstaclesRef.current = obstacles; }, [obstacles]);
  useEffect(() => { scoreRef.current = score; }, [score]);
  useEffect(() => { gameSpeedRef.current = gameSpeed; }, [gameSpeed]);
  useEffect(() => { frameCountRef.current = frameCount; }, [frameCount]);
  useEffect(() => { nextObstacleFrameRef.current = nextObstacleFrame; }, [nextObstacleFrame]);
  useEffect(() => { gameOverRef.current = gameOver; }, [gameOver]);
  useEffect(() => { groundOffsetXRef.current = groundOffsetX; }, [groundOffsetX]);
  useEffect(() => { hasHeartRef.current = hasHeart; }, [hasHeart]);
  useEffect(() => { isImmuneUntilRef.current = isImmuneUntil; }, [isImmuneUntil]);
  useEffect(() => { gameMessageRef.current = gameMessage; }, [gameMessage]);
  useEffect(() => { messageClearTimeRef.current = messageClearTime; }, [messageClearTime]);
  useEffect(() => { highScoreRef.current = highScore; }, [highScore]);
  useEffect(() => { selectedSkinRef.current = selectedSkin; }, [selectedSkin]);


  const generateStars = useCallback(() => {
    const newStars: Star[] = [];
    for (let i = 0; i < 30; i++) {
      newStars.push({
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * (GROUND_Y - 50), // Stars above ground
        size: Math.random() > 0.7 ? 2 : 1, // Some bigger stars
      });
    }
    setStars(newStars);
  }, []);

  const resetGame = useCallback((keepSkin: boolean) => {
    setPlayerY(GROUND_Y - PLAYER_BASE_HEIGHT);
    playerYRef.current = GROUND_Y - PLAYER_BASE_HEIGHT;
    setPlayerVelocityY(0);
    playerVelocityYRef.current = 0;
    setIsJumping(false);
    isJumpingRef.current = false;
    setObstacles([]);
    obstaclesRef.current = [];
    setScore(0);
    scoreRef.current = 0;
    setGameSpeed(5);
    gameSpeedRef.current = 5;
    setFrameCount(0);
    frameCountRef.current = 0;
    setGroundOffsetX(0);
    groundOffsetXRef.current = 0;
    setNextObstacleFrame(Math.floor(Math.random() * (OBSTACLE_SPAWN_INTERVAL_MAX - OBSTACLE_SPAWN_INTERVAL_MIN + 1)) + OBSTACLE_SPAWN_INTERVAL_MIN);
    setHasHeart(false); // Reset heart on new game
    hasHeartRef.current = false;
    setIsImmuneUntil(0); // No immunity at start
    isImmuneUntilRef.current = 0;
    setGameMessage(null);
    gameMessageRef.current = null;
    setMessageClearTime(0);
    messageClearTimeRef.current = 0;

    if (!keepSkin) {
      setSelectedSkin('Human'); // Default to Human if not keeping skin
      selectedSkinRef.current = 'Human';
    }
  }, []);

  useEffect(() => {
    const storedHighScore = localStorage.getItem('warriorRunHighScore');
    if (storedHighScore) {
      setHighScore(parseInt(storedHighScore, 10));
      highScoreRef.current = parseInt(storedHighScore, 10);
    }
    generateStars();
    resetGame(false); // Initial reset, don't keep skin
    setGameOver(true); // Ensure it starts in game over state for selection
    gameOverRef.current = true;
  }, [generateStars, resetGame]);

  useEffect(() => {
    if (gameOverRef.current && scoreRef.current > 0) { // Only update high score if game actually ended after playing
      if (scoreRef.current > highScoreRef.current) {
        setHighScore(scoreRef.current);
        highScoreRef.current = scoreRef.current;
        localStorage.setItem('warriorRunHighScore', scoreRef.current.toString());
      }
    }
  }, [gameOver]); // Rerun when gameOver state changes


  const drawSkinSelectionUIOnCanvas = (ctx: CanvasRenderingContext2D) => {
    ctx.font = 'bold 18px "Courier New", Courier, monospace';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.fillText('Choose Your Warrior!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 70);

    // Define layout for skin previews
    const previewContainerWidth = PLAYER_BASE_WIDTH * 1.5; // Visual size of character preview box
    const previewContainerHeight = PLAYER_BASE_HEIGHT * 1.5;
    const textHeight = 15; // Space for the skin name text
    const totalPreviewHeight = previewContainerHeight + textHeight; // Total clickable height for one preview
    const spacing = 25;
    const totalWidthNeeded = skinOptions.length * (previewContainerWidth + spacing) - spacing;
    let currentX = (CANVAS_WIDTH - totalWidthNeeded) / 2;
    const previewY = CANVAS_HEIGHT / 2 - 40; // Y position for the top of character previews

    skinPreviewBoxes.current = []; // Clear old boxes

    // Create a temporary canvas to draw each skin for preview
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = PLAYER_BASE_WIDTH;
    tempCanvas.height = PLAYER_BASE_HEIGHT;
    const tempCtx = tempCanvas.getContext('2d');

    if (!tempCtx) return; // Should not happen
    tempCtx.imageSmoothingEnabled = false; // Keep it pixelated

    skinOptions.forEach((skin) => {
      // Clear and draw the skin on the temporary canvas
      tempCtx.clearRect(0, 0, PLAYER_BASE_WIDTH, PLAYER_BASE_HEIGHT);
      drawPlayer(tempCtx, 0, 0, skin); // Draw at (0,0) on temp canvas

      // Calculate drawing dimensions for the preview on the main canvas
      // Aim to fit within previewContainerWidth/Height while maintaining aspect ratio
      let drawWidth = previewContainerWidth * 0.8; // Scale down a bit for padding
      let drawHeight = (PLAYER_BASE_HEIGHT / PLAYER_BASE_WIDTH) * drawWidth;
      if (drawHeight > previewContainerHeight * 0.8) {
          drawHeight = previewContainerHeight * 0.8;
          drawWidth = (PLAYER_BASE_WIDTH / PLAYER_BASE_HEIGHT) * drawHeight;
      }
      const drawX = currentX + (previewContainerWidth - drawWidth) / 2;
      const drawY = previewY + (previewContainerHeight - drawHeight) / 2;

      // Draw the preview image from temp canvas to main canvas
      ctx.drawImage(tempCanvas, drawX, drawY, drawWidth, drawHeight);

      // Highlight selected skin
      if (skin === selectedSkinRef.current) {
        ctx.strokeStyle = '#FFFF00'; // Yellow border for selected
        ctx.lineWidth = 2;
        ctx.strokeRect(currentX -2 , previewY -2, previewContainerWidth + 4, previewContainerHeight + 4);
      }

      // Draw skin name
      ctx.font = '12px "Courier New", Courier, monospace';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      const textY = previewY + previewContainerHeight + textHeight - 5; // Position text below the preview
      ctx.fillText(skin, currentX + previewContainerWidth / 2, textY);

      // Store clickable area for this skin
      skinPreviewBoxes.current.push({
          skin,
          x: currentX,
          y: previewY,
          width: previewContainerWidth, // Visual width
          height: previewContainerHeight, // Visual height
          clickableWidth: previewContainerWidth, // Clickable area is the container
          clickableHeight: totalPreviewHeight // Clickable area includes text
      });

      currentX += previewContainerWidth + spacing;
    });

    // Draw instruction text
    ctx.font = '14px "Courier New", Courier, monospace';
    if (selectedSkinRef.current) {
       ctx.fillStyle = '#00FF00'; // Green text
       ctx.fillText(`Selected: ${selectedSkinRef.current}. Tap Screen or Spacebar to Start!`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 45);
    } else {
       ctx.fillStyle = '#CCCCCC'; // Grey text
       ctx.fillText('Tap a warrior to select.', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 45);
    }
  };


  const handleCanvasInteraction = useCallback((clickX?: number, clickY?: number) => {
    if (gameOverRef.current) {
        if (clickX !== undefined && clickY !== undefined) { // Click/Tap event
            let skinClicked = false;
            for (const box of skinPreviewBoxes.current) {
                if (clickX >= box.x && clickX <= box.x + box.clickableWidth &&
                    clickY >= box.y && clickY <= box.y + box.clickableHeight) {
                    setSelectedSkin(box.skin); // Update state, ref will update via useEffect
                    selectedSkinRef.current = box.skin; // Directly update ref for immediate feedback if needed
                    skinClicked = true;
                    break;
                }
            }
            // If not clicked on a skin, but a skin is selected, start game
            if (!skinClicked && selectedSkinRef.current) {
                resetGame(true); // Keep selected skin
                setGameOver(false); // Start game
                gameOverRef.current = false;
            }
        } else { // Spacebar event (no clickX/clickY)
            if (selectedSkinRef.current) { // If a skin is selected, start game
                resetGame(true);
                setGameOver(false);
                gameOverRef.current = false;
            }
        }
    } else { // Game is running
      if (!isJumpingRef.current && Date.now() > isImmuneUntilRef.current) { // Only jump if not already jumping and not immune
        setIsJumping(true);
        isJumpingRef.current = true;
        setPlayerVelocityY(-JUMP_POWER);
        playerVelocityYRef.current = -JUMP_POWER;
      }
    }
  }, [resetGame]);


  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleCanvasInteraction(); // Call without click coordinates for spacebar
      }
    };

    const canvasElem = canvasRef.current;
    const handleClickOrTap = (event: MouseEvent | TouchEvent) => {
        event.preventDefault(); // Prevent default actions like scrolling or double-tap zoom
        if (!canvasElem) return;
        const rect = canvasElem.getBoundingClientRect();
        let interactionX, interactionY;
        if (event instanceof MouseEvent) {
            interactionX = event.clientX - rect.left;
            interactionY = event.clientY - rect.top;
        } else { // TouchEvent
            interactionX = event.touches[0].clientX - rect.left;
            interactionY = event.touches[0].clientY - rect.top;
        }
        handleCanvasInteraction(interactionX, interactionY);
    };

    window.addEventListener('keydown', handleKeyPress);
    if (canvasElem) {
        // Using 'click' for mouse and 'touchstart' for touch devices
        canvasElem.addEventListener('click', handleClickOrTap);
        canvasElem.addEventListener('touchstart', handleClickOrTap, { passive: false }); // passive: false to allow preventDefault
    }

    return () => {
      window.removeEventListener('keydown', handleKeyPress);
      if (canvasElem) {
        canvasElem.removeEventListener('click', handleClickOrTap);
        canvasElem.removeEventListener('touchstart', handleClickOrTap);
      }
    };
  }, [handleCanvasInteraction]);


  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false; // For pixel art

    const loop = () => {
      const currentTime = Date.now();

      if (gameOverRef.current) {
        ctx.fillStyle = '#000020'; // Dark blue night sky
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        drawNightSky(ctx, stars);
        drawGround(ctx, 0); // Static ground for menu

        // Display "GAME OVER" and scores if a game just ended
        if (scoreRef.current > 0) {
          ctx.fillStyle = 'rgba(0, 0, 20, 0.7)'; // Semi-transparent overlay
          ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

          ctx.font = 'bold 24px "Courier New", Courier, monospace';
          ctx.fillStyle = '#FFFFFF';
          ctx.textAlign = 'center';
          ctx.fillText('GAME OVER', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 30);
          ctx.font = '16px "Courier New", Courier, monospace';
          ctx.fillText(`Score: ${scoreRef.current}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
          ctx.fillText(`High Score: ${highScoreRef.current}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20);
           // Reset score after displaying so it doesn't show GAME OVER on initial load
           // but only after a game has actually been played.
           // A small delay might be needed if the transition is too fast.
           setTimeout(() => {
            if (gameOverRef.current) scoreRef.current = 0; // Condition to avoid resetting during game start
           }, 100); // Give it a moment to render before resetting for next skin selection display
        } else {
            // If score is 0 and game is over, it's the initial skin selection screen
            drawSkinSelectionUIOnCanvas(ctx);
        }

        gameLoopRef.current = requestAnimationFrame(loop);
        return;
      }

      // ---- GAME RUNNING LOGIC ----
      const gameCanUpdate = currentTime > isImmuneUntilRef.current; // Check if immunity period is over

      if (gameCanUpdate) {
        setFrameCount(prev => prev + 1); // Update React state
        frameCountRef.current +=1; // Update ref for immediate use in loop

        // Player physics
        let newPlayerY = playerYRef.current + playerVelocityYRef.current;
        let newPlayerVelocityY = playerVelocityYRef.current + GRAVITY;

        if (newPlayerY >= GROUND_Y - PLAYER_BASE_HEIGHT) {
          newPlayerY = GROUND_Y - PLAYER_BASE_HEIGHT;
          newPlayerVelocityY = 0;
          setIsJumping(false); // Update React state
          isJumpingRef.current = false; // Update ref
        }
        setPlayerY(newPlayerY);
        playerYRef.current = newPlayerY;
        setPlayerVelocityY(newPlayerVelocityY);
        playerVelocityYRef.current = newPlayerVelocityY;

        // Move and filter obstacles
        let currentObs = obstaclesRef.current
          .map(ob => ({ ...ob, x: ob.x - gameSpeedRef.current }))
          .filter(ob => ob.x + ob.width > 0);

        // Spawn new obstacles
        if (frameCountRef.current >= nextObstacleFrameRef.current) {
          setFrameCount(0); // Reset React state
          frameCountRef.current = 0; // Reset ref
          setNextObstacleFrame(Math.floor(Math.random() * (OBSTACLE_SPAWN_INTERVAL_MAX - OBSTACLE_SPAWN_INTERVAL_MIN + 1)) + OBSTACLE_SPAWN_INTERVAL_MIN);
          nextObstacleFrameRef.current = Math.floor(Math.random() * (OBSTACLE_SPAWN_INTERVAL_MAX - OBSTACLE_SPAWN_INTERVAL_MIN + 1)) + OBSTACLE_SPAWN_INTERVAL_MIN;


          // Calculate dynamic orc size based on score
          const orcGrowthFactor = Math.floor(scoreRef.current / 1000);
          const currentOrcWidth = BASE_ORC_WIDTH + (orcGrowthFactor * 5);
          const currentOrcHeight = BASE_ORC_HEIGHT + (orcGrowthFactor * 5);

          const randomType = Math.random();
          let newObstacle: Obstacle | null = null;

          if (randomType < 0.08 && !hasHeartRef.current) { // Spawn heart if player doesn't have one
            newObstacle = {
              id: Date.now(), x: CANVAS_WIDTH, y: GROUND_Y - HEART_HEIGHT - HEART_Y_OFFSET,
              width: HEART_WIDTH, height: HEART_HEIGHT, type: 'heart',
            };
          } else if (randomType < 0.6) { // Spawn orc
             newObstacle = {
              id: Date.now(), x: CANVAS_WIDTH, y: GROUND_Y - currentOrcHeight,
              width: currentOrcWidth, height: currentOrcHeight, type: 'orc',
            };
          } else { // Spawn axe
            const axeY = Math.floor(Math.random() * (AXE_MIN_Y - AXE_MAX_Y + 1)) + AXE_MAX_Y;
            newObstacle = {
              id: Date.now(), x: CANVAS_WIDTH, y: axeY,
              width: AXE_WIDTH, height: AXE_HANDLE_HEIGHT, type: 'axe', // Use handle height for main collision
            };
          }
          if (newObstacle) currentObs.push(newObstacle);
        }
        setObstacles([...currentObs]); // Update React state
        obstaclesRef.current = [...currentObs]; // Update ref

        // Animate ground
        setGroundOffsetX(prev => (prev + gameSpeedRef.current * 0.5) % (STONE_SIZE * 4)); // Adjust multiplier for apparent speed
        groundOffsetXRef.current = (groundOffsetXRef.current + gameSpeedRef.current * 0.5) % (STONE_SIZE * 4);


        // Collision detection
        const playerRect = { x: playerXConstant, y: playerYRef.current, width: PLAYER_BASE_WIDTH * 0.8, height: PLAYER_BASE_HEIGHT * 0.9 }; // Slightly smaller for forgiving collision
        const playerColX = playerXConstant + PLAYER_BASE_WIDTH * 0.1; // Adjusted X for collision box
        const playerColY = playerYRef.current + PLAYER_BASE_HEIGHT * 0.05; // Adjusted Y for collision box


        for (let i = currentObs.length - 1; i >= 0; i--) {
          const ob = currentObs[i];
          let collisionDetected = false;
          let obRect;

          if (ob.type === 'axe') {
            // Consider both blade and part of handle for collision
            const bladeRect = { x: ob.x, y: ob.y, width: AXE_WIDTH, height: AXE_HEIGHT };
            const handleRect = { x: ob.x + AXE_WIDTH / 2 - 2, y: ob.y, width: 4, height: AXE_HANDLE_HEIGHT };
             if ( (playerColX < bladeRect.x + bladeRect.width && playerColX + playerRect.width > bladeRect.x && playerColY < bladeRect.y + bladeRect.height && playerColY + playerRect.height > bladeRect.y) ||
                  (playerColX < handleRect.x + handleRect.width && playerColX + playerRect.width > handleRect.x && playerColY < handleRect.y + handleRect.height && playerColY + playerRect.height > handleRect.y) ) {
              collisionDetected = true;
            }
          } else if (ob.type === 'orc') {
            obRect = { x: ob.x, y: ob.y, width: ob.width * 0.8, height: ob.height * 0.9 }; // Orc collision box
            const orcColX = ob.x + ob.width * 0.1;
            const orcColY = ob.y + ob.height * 0.05;
            if (playerColX < orcColX + obRect.width && playerColX + playerRect.width > orcColX && playerColY < orcColY + obRect.height && playerColY + playerRect.height > orcColY) {
              collisionDetected = true;
            }
          } else if (ob.type === 'heart') {
            obRect = { x: ob.x, y: ob.y, width: ob.width, height: ob.height };
             if (playerColX < obRect.x + obRect.width && playerColX + playerRect.width > obRect.x && playerColY < obRect.y + obRect.height && playerColY + playerRect.height > obRect.y) {
              setHasHeart(true);
              hasHeartRef.current = true;
              currentObs.splice(i, 1); // Remove heart from obstacles
              setObstacles([...currentObs]); // Update React state
              obstaclesRef.current = [...currentObs]; // Update ref
              // No game over, continue loop for this frame
             }
          }

          if (collisionDetected) {
            if (hasHeartRef.current) {
              setHasHeart(false); // Use the heart
              hasHeartRef.current = false;
              setIsImmuneUntil(currentTime + 3000); // 3 seconds of immunity
              isImmuneUntilRef.current = currentTime + 3000;
              setGameMessage("Heart Spent! Get Ready!");
              gameMessageRef.current = "Heart Spent! Get Ready!";
              setMessageClearTime(currentTime + 3000);
              messageClearTimeRef.current = currentTime + 3000;

              // Remove the colliding obstacle
              currentObs.splice(i, 1);
              setObstacles([...currentObs]);
              obstaclesRef.current = [...currentObs];

            } else {
              setGameOver(true); // Game over if no heart
              gameOverRef.current = true;
            }
            break; // Stop checking collisions for this frame
          }
        }
        if (!gameOverRef.current) {
          setScore(prev => prev + 1); // Update React state for score
          scoreRef.current +=1; // Update ref for immediate use

          if (scoreRef.current > 0 && scoreRef.current % 500 === 0) {
            setGameSpeed(prev => Math.min(prev + 0.5, MAX_GAME_SPEED));
            gameSpeedRef.current = Math.min(gameSpeedRef.current + 0.5, MAX_GAME_SPEED);
          }
        }
      } else { // Player is immune, only update player physics (gravity)
        let newPlayerY = playerYRef.current + playerVelocityYRef.current;
        let newPlayerVelocityY = playerVelocityYRef.current + GRAVITY;

        if (newPlayerY >= GROUND_Y - PLAYER_BASE_HEIGHT) {
          newPlayerY = GROUND_Y - PLAYER_BASE_HEIGHT;
          newPlayerVelocityY = 0;
          setIsJumping(false); // Update React state
          isJumpingRef.current = false; // Update ref
        }
        setPlayerY(newPlayerY);
        playerYRef.current = newPlayerY;
        setPlayerVelocityY(newPlayerVelocityY);
        playerVelocityYRef.current = newPlayerVelocityY;
      }


      // Drawing phase
      ctx.fillStyle = '#000020'; // Dark blue night sky
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      drawNightSky(ctx, stars);
      drawGround(ctx, groundOffsetXRef.current);
      drawPlayer(ctx, playerXConstant, playerYRef.current, selectedSkinRef.current);
      obstaclesRef.current.forEach(ob => drawObstacle(ctx, ob));

      // UI Text (Score, Heart indicator)
      ctx.font = '16px "Courier New", Courier, monospace';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.fillText(`Score: ${scoreRef.current}`, 10, 20);

      if (hasHeartRef.current) {
        ctx.fillStyle = HEART_COLOR;
        const heartIconX = 100; // Adjusted position
        const heartIconY = 8;
        const heartIconW = 12; // Small icon
        const heartIconH = 10;
        // Simplified small heart drawing
        drawPixelRect(ctx, heartIconX + heartIconW * 0.25, heartIconY, heartIconW * 0.25, heartIconH * 0.3, HEART_COLOR);
        drawPixelRect(ctx, heartIconX + heartIconW * 0.50, heartIconY, heartIconW * 0.25, heartIconH * 0.3, HEART_COLOR);
        drawPixelRect(ctx, heartIconX + heartIconW * 0.10, heartIconY + heartIconH * 0.2, heartIconW * 0.8, heartIconH * 0.4, HEART_COLOR);
        drawPixelRect(ctx, heartIconX + heartIconW * 0.25, heartIconY + heartIconH * 0.5, heartIconW * 0.5, heartIconH * 0.4, HEART_COLOR);
        drawPixelRect(ctx, heartIconX + heartIconW * 0.40, heartIconY + heartIconH * 0.8, heartIconW * 0.2, heartIconH * 0.2, HEART_COLOR);

      }
       ctx.fillStyle = '#FFFFFF'; // Reset fillStyle for other text
       ctx.textAlign = 'right';
       ctx.fillText(`High Score: ${highScoreRef.current}`, CANVAS_WIDTH - 10, 20);


      // Display game message if active
      if (gameMessageRef.current && currentTime < messageClearTimeRef.current) {
        ctx.font = 'bold 20px "Courier New", Courier, monospace';
        ctx.fillStyle = '#FFFF00'; // Yellow message
        ctx.textAlign = 'center';
        const countdown = Math.ceil((messageClearTimeRef.current - currentTime) / 1000);
        ctx.fillText(`${gameMessageRef.current} ${countdown > 0 ? countdown : ''}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 20);
      } else if (gameMessageRef.current && currentTime >= messageClearTimeRef.current) {
        setGameMessage(null); // Clear React state
        gameMessageRef.current = null; // Clear ref
      }

      if (!gameOverRef.current) {
        gameLoopRef.current = requestAnimationFrame(loop);
      } else {
        // If game over is set by collision, this will stop the main game logic and start showing game over screen in next frame
        gameLoopRef.current = requestAnimationFrame(loop);
      }
    };

    gameLoopRef.current = requestAnimationFrame(loop);

    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
    };
  // Only re-run the effect if gameOver changes, or high score (for display on game over screen)
  }, [gameOver, highScore, stars, generateStars, resetGame, handleCanvasInteraction]);

  return (
    <div className="flex flex-col items-center">
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="border-2 border-primary bg-background shadow-lg cursor-pointer"
        style={{ imageRendering: 'pixelated' }} // Ensures crisp pixels
      />
    </div>
  );
};

export default WarriorRunGame;

