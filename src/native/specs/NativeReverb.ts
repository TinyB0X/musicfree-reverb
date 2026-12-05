import { TurboModuleRegistry, type TurboModule } from 'react-native';

/** 软件混响原生桥：参数由 core/reverb 计算后下发，原生侧只做参数搬运。 */
export interface Spec extends TurboModule {
    setEnabled(enabled: boolean): void;
    setParams(
        wetDb: number,
        rt60: number,
        hf: number,
        diff: number,
        width: number,
        pre: number,
        erDb: number,
        erSize: number,
        tcLow: number,
        tcMid: number,
        tcHigh: number,
    ): void;
}

export default TurboModuleRegistry.get<Spec>('NativeReverb');
