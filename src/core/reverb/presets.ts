/**
 * 空间混响预设：数值来自网易云音乐 APK 的 assets/audioeffect/reverb 预设文件
 * （pdelay / dtime / hfdamping / diffusion / swidth），并附带它的 ol 电平与 tc 三段滤波。
 */
export interface ReverbPreset {
    id: string;
    name: string;
    /** 预延迟 ms */
    pdelay: number;
    /** 衰减时间 RT60 秒 */
    rt60: number;
    /** 高频阻尼 1.5~3.5 */
    hf: number;
    /** 扩散 0~1 */
    diff: number;
    /** 立体声宽度 0~1 */
    width: number;
    /** 湿声电平 dB（网易云原始值） */
    wetDb: number;
    /** 早反射电平 dB */
    erDb: number;
    /** 早反射空间 0~1 */
    erSize: number;
    /** TC 三段滤波增益 dB（200Hz / 2kHz / 8kHz） */
    tcLow: number;
    tcMid: number;
    tcHigh: number;
}

export const REVERB_PRESETS: ReverbPreset[] = [
    {
        id: 'bathroom',
        name: '浴室',
        pdelay: 0,
        rt60: 3.59,
        hf: 2.0,
        diff: 0.4,
        width: 0.61,
        wetDb: -14,
        erDb: -3,
        erSize: 0.5,
        tcLow: -1,
        tcMid: -3,
        tcHigh: 0,
    },
    {
        id: 'bright_chamber',
        name: '明亮房间',
        pdelay: 25,
        rt60: 2.4,
        hf: 2.0,
        diff: 0.8,
        width: 1.0,
        wetDb: -14,
        erDb: -15,
        erSize: 0.8,
        tcLow: -2,
        tcMid: -2.5,
        tcHigh: -3,
    },
    {
        id: 'large_room',
        name: '大房间',
        pdelay: 25,
        rt60: 1.2,
        hf: 2.5,
        diff: 0.8,
        width: 0.83,
        wetDb: -11,
        erDb: -14,
        erSize: 0.6,
        tcLow: -1,
        tcMid: -3,
        tcHigh: -3,
    },
    {
        id: 'large_hall',
        name: '大厅',
        pdelay: 130,
        rt60: 3.5,
        hf: 3.5,
        diff: 0.8,
        width: 1.0,
        wetDb: -18,
        erDb: -30,
        erSize: 1.0,
        tcLow: 2,
        tcMid: -6,
        tcHigh: -4,
    },
    {
        id: 'recital_hall',
        name: '演奏厅',
        pdelay: 100,
        rt60: 2.59,
        hf: 3.39,
        diff: 0.52,
        width: 0.89,
        wetDb: -15,
        erDb: -12,
        erSize: 0.85,
        tcLow: -6,
        tcMid: 0,
        tcHigh: -3.5,
    },
    {
        id: 'pool',
        name: '泳池',
        pdelay: 50,
        rt60: 4.5,
        hf: 2.0,
        diff: 0.5,
        width: 0.61,
        wetDb: -17,
        erDb: -8,
        erSize: 1.0,
        tcLow: -4,
        tcMid: 0,
        tcHigh: 0,
    },
    {
        id: 'night_club',
        name: '夜店',
        pdelay: 25,
        rt60: 1.5,
        hf: 2.79,
        diff: 0.8,
        width: 0.83,
        wetDb: -14,
        erDb: -23,
        erSize: 0.7,
        tcLow: -1,
        tcMid: -3,
        tcHigh: -5,
    },
    {
        id: 'concrete_venue',
        name: '混凝场地',
        pdelay: 110,
        rt60: 2.5,
        hf: 2.79,
        diff: 0.44,
        width: 1.0,
        wetDb: -18,
        erDb: -5,
        erSize: 0.9,
        tcLow: -4,
        tcMid: 0,
        tcHigh: 0,
    },
    {
        id: 'small_plate',
        name: '小空间',
        pdelay: 0,
        rt60: 2.4,
        hf: 2.0,
        diff: 0.8,
        width: 0.5,
        wetDb: -13,
        erDb: -30,
        erSize: 0.8,
        tcLow: -6,
        tcMid: 0,
        tcHigh: -3,
    },
    {
        id: 'vocal_plate',
        name: '人声',
        pdelay: 0,
        rt60: 1.2,
        hf: 1.78,
        diff: 0.8,
        width: 0.83,
        wetDb: -12,
        erDb: -9,
        erSize: 0.2,
        tcLow: -6,
        tcMid: 4,
        tcHigh: -1,
    },
];

export function getReverbPreset(id: string): ReverbPreset {
    return REVERB_PRESETS.find(p => p.id === id) ?? REVERB_PRESETS[3];
}
