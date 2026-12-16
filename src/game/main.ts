import { AUTO, Game, Scale, Types } from 'phaser';
import { ApartmentScene } from './scenes/ApartmentScene';
import { Boot } from './scenes/Boot';
import { MenuBackdropScene } from './scenes/MenuBackdropScene';
import { Preloader } from './scenes/Preloader';

export const LOGICAL_WIDTH = 384;
export const LOGICAL_HEIGHT = 216;

const config: Types.Core.GameConfig = {
    type: AUTO,
    width: LOGICAL_WIDTH,
    height: LOGICAL_HEIGHT,
    parent: 'game-container',
    backgroundColor: '#17252E',
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    scale: {
        mode: Scale.FIT,
        autoCenter: Scale.CENTER_BOTH,
        width: LOGICAL_WIDTH,
        height: LOGICAL_HEIGHT,
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { x: 0, y: 0 },
            debug: false,
        },
    },
    scene: [Boot, Preloader, MenuBackdropScene, ApartmentScene],
};

const StartGame = (parent: string): Game => {
    return new Game({ ...config, parent });
};

export default StartGame;
