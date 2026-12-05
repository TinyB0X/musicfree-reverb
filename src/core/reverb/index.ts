/**
 * 混响业务层：设置持久化在 MMKV（App.Reverb），参数换算后下发 NativeReverb。
 * 原生 DSP 挂在播放器的 AudioSink 上，开关与参数都是进程级的。
 */
import { atom } from 'jotai';

import { getObject, getOrCreateMMKV, setObject } from '@/infra/storage';
import NativeReverb from '@/native/specs/NativeReverb';
import { atomStore } from '@/utils/atomStore';

import { getReverbPreset, REVERB_PRESETS } from './presets';

import type { ReverbPreset } from './presets';

export type { ReverbPreset } from './presets';
export { REVERB_PRESETS, getReverbPreset } from './presets';

interface PersistedState {
    enabled: boolean;
    presetId: string;
    intensity: number;
    /** 衰减时间覆盖（秒），null = 用预设 */
    decay: number | null;
    /** 湿声电平覆盖（dB），null = 用预设 + 强度 */
    wet: number | null;
    /** 高频阻尼覆盖（1.5~3.5），null = 用预设 */
    damping?: number | null;
    /** 预延迟覆盖（ms），null = 用预设 */
    preDelay?: number | null;
    /** 立体声宽度覆盖（0~1），null = 用预设 */
    width?: number | null;
}

const STORE_ID = 'App.Reverb';
const STORE_KEY = 'state';

const mmkv = getOrCreateMMKV(STORE_ID);
const restored: PersistedState = getObject<PersistedState>(mmkv, STORE_KEY) ?? {
    enabled: false,
    presetId: 'large_hall',
    intensity: 80,
    decay: null,
    wet: null,
};

export const reverbAvailableAtom = atom(!!NativeReverb);
export const reverbEnabledAtom = atom(restored.enabled);
export const reverbPresetAtom = atom(restored.presetId);
export const reverbIntensityAtom = atom(restored.intensity);
export const reverbDecayAtom = atom<number | null>(restored.decay);
export const reverbWetAtom = atom<number | null>(restored.wet);
export const reverbDampingAtom = atom<number | null>(restored.damping ?? null);
export const reverbPreDelayAtom = atom<number | null>(restored.preDelay ?? null);
export const reverbWidthAtom = atom<number | null>(restored.width ?? null);

function clamp(value: number, min: number, max: number): number {
    if (!Number.isFinite(value)) {
        return min;
    }
    return Math.min(max, Math.max(min, value));
}

/** 当前生效的湿声电平：预设电平 + 强度换算；高级覆盖优先 */
export function computeWetDb(): number {
    const preset = getReverbPreset(atomStore.get(reverbPresetAtom));
    const override = atomStore.get(reverbWetAtom);
    if (typeof override === 'number') {
        return clamp(override, -60, 0);
    }
    const intensity = clamp(atomStore.get(reverbIntensityAtom), 0, 100) / 100;
    return clamp(preset.wetDb + 16 - (1 - intensity) * 12, -60, 0);
}

/** 当前生效的高频阻尼 */
export function computeHf(): number {
    const preset = getReverbPreset(atomStore.get(reverbPresetAtom));
    const override = atomStore.get(reverbDampingAtom);
    return clamp(typeof override === 'number' ? override : preset.hf, 1.5, 3.5);
}

/** 当前生效的预延迟 ms */
export function computePreDelay(): number {
    const preset = getReverbPreset(atomStore.get(reverbPresetAtom));
    const override = atomStore.get(reverbPreDelayAtom);
    return clamp(typeof override === 'number' ? override : preset.pdelay, 0, 150);
}

/** 当前生效的立体声宽度 */
export function computeWidth(): number {
    const preset = getReverbPreset(atomStore.get(reverbPresetAtom));
    const override = atomStore.get(reverbWidthAtom);
    return clamp(typeof override === 'number' ? override : preset.width, 0, 1);
}

/** 当前生效的衰减时间：高级覆盖优先 */
export function computeRt60(): number {
    const preset = getReverbPreset(atomStore.get(reverbPresetAtom));
    const override = atomStore.get(reverbDecayAtom);
    return clamp(typeof override === 'number' ? override : preset.rt60, 0.4, 6);
}

function persist(): void {
    setObject(mmkv, STORE_KEY, {
        enabled: atomStore.get(reverbEnabledAtom),
        presetId: atomStore.get(reverbPresetAtom),
        intensity: atomStore.get(reverbIntensityAtom),
        decay: atomStore.get(reverbDecayAtom),
        wet: atomStore.get(reverbWetAtom),
        damping: atomStore.get(reverbDampingAtom),
        preDelay: atomStore.get(reverbPreDelayAtom),
        width: atomStore.get(reverbWidthAtom),
    } satisfies PersistedState);
}

function push(): void {
    if (!NativeReverb) {
        return;
    }
    const preset = getReverbPreset(atomStore.get(reverbPresetAtom));
    try {
        NativeReverb.setParams(
            computeWetDb(),
            computeRt60(),
            computeHf(),
            preset.diff,
            computeWidth(),
            computePreDelay(),
            preset.erDb,
            preset.erSize,
            preset.tcLow,
            preset.tcMid,
            preset.tcHigh,
        );
        NativeReverb.setEnabled(atomStore.get(reverbEnabledAtom));
    } catch {
        // 原生缺失 / 参数异常：保持 UI 状态，不影响播放
    }
}

export const reverb = {
    /** 启动时重放持久化配置（player.setup 之后调用即可，DSP 已在 AudioSink 里） */
    setup(): void {
        if (!NativeReverb) {
            return;
        }
        push();
    },
    setEnabled(enabled: boolean): void {
        atomStore.set(reverbEnabledAtom, enabled);
        persist();
        push();
    },
    setPreset(presetId: string): void {
        atomStore.set(reverbPresetAtom, presetId);
        persist();
        push();
    },
    setIntensity(intensity: number): void {
        atomStore.set(reverbIntensityAtom, clamp(Math.round(intensity), 0, 100));
        persist();
        push();
    },
    /** 衰减覆盖：传 null 恢复预设 */
    setDecay(decay: number | null): void {
        atomStore.set(
            reverbDecayAtom,
            typeof decay === 'number' ? clamp(decay, 0.4, 6) : null,
        );
        persist();
        push();
    },
    /** 湿声覆盖：传 null 恢复预设 + 强度 */
    setWet(wet: number | null): void {
        atomStore.set(reverbWetAtom, typeof wet === 'number' ? clamp(wet, -60, 0) : null);
        persist();
        push();
    },
    /** 阻尼覆盖：传 null 恢复预设 */
    setDamping(damping: number | null): void {
        atomStore.set(reverbDampingAtom, typeof damping === 'number' ? clamp(damping, 1.5, 3.5) : null);
        persist();
        push();
    },
    /** 预延迟覆盖：传 null 恢复预设 */
    setPreDelay(preDelay: number | null): void {
        atomStore.set(reverbPreDelayAtom, typeof preDelay === 'number' ? clamp(preDelay, 0, 150) : null);
        persist();
        push();
    },
    /** 宽度覆盖：传 null 恢复预设 */
    setWidth(width: number | null): void {
        atomStore.set(reverbWidthAtom, typeof width === 'number' ? clamp(width, 0, 1) : null);
        persist();
        push();
    },
    /** 恢复当前预设的默认参数（清空所有高级覆盖） */
    resetAdvanced(): void {
        atomStore.set(reverbDecayAtom, null);
        atomStore.set(reverbWetAtom, null);
        atomStore.set(reverbDampingAtom, null);
        atomStore.set(reverbPreDelayAtom, null);
        atomStore.set(reverbWidthAtom, null);
        persist();
        push();
    },
};
