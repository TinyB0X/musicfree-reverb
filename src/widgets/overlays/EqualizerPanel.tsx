/**
 * 音效 / 均衡器面板（底部 Panel）：全局音效，即时生效
 * 主开关 + 系统预设（英文名 i18n 映射中文）+ 频段竖滑块（双极、零线）+ 重置
 * 关闭态控件降透明度但仍可交互，拖动 / 选预设由 core/audioEffect 自动开启
 * 不可用时给不支持提示（入口通常已按 available 隐藏）；正文纵向可滚，频段横向可滚（多段设备）
 */
import { useAtomValue } from 'jotai';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { definePanel } from '@/components/overlay';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Slider } from '@/components/ui/Slider';
import { Switch } from '@/components/ui/Switch';
import { Text } from '@/components/ui/Text';
import { VerticalSlider } from '@/components/ui/VerticalSlider';
import {
    audioEffect,
    useEqualizerAvailable,
    useEqualizerBands,
    useEqualizerEnabled,
    useEqualizerPreset,
    useEqualizerPresets,
} from '@/core/audioEffect';
import {
    REVERB_PRESETS,
    computeHf,
    computePreDelay,
    computeRt60,
    computeWetDb,
    computeWidth,
    getReverbPreset,
    reverb,
    reverbAvailableAtom,
    reverbDampingAtom,
    reverbDecayAtom,
    reverbEnabledAtom,
    reverbIntensityAtom,
    reverbWetAtom,
    reverbPreDelayAtom,
    reverbPresetAtom,
    reverbWidthAtom,
} from '@/core/reverb';
import { space, useColors } from '@/design';
import { useT } from '@/i18n';
import { useEqualizerPresetLabel } from '@/widgets/hooks/useEqualizerPresetLabel';

import type { EqualizerBand } from '@/core/audioEffect';

/** 频段增益吸附步长（millibel）：100 = 1 dB，拖动按整 dB 跳档 */
const GAIN_STEP = 100;
/** 频段竖滑块轨道高度；拖到两端时滑块球会溢出轨道半个球，故列内另留上下间距 */
const BAND_HEIGHT = 124;
/** 每频段列固定宽度：各列等宽（容 44 命中区滑块 + ±15 dB / 频率标签），与内容无关 */
const BAND_WIDTH = 56;

/** millibel → dB 展示（+6 dB / 0 dB / −2 dB） */
function formatDb(millibel: number): string {
    const db = Math.round(millibel / 100);
    if (db > 0) {
        return `+${db} dB`;
    }
    if (db < 0) {
        return `−${-db} dB`;
    }
    return '0 dB';
}

/** 中心频率 → 展示（60Hz / 3.6k / 14k） */
function formatHz(hz: number): string {
    return hz >= 1000 ? `${Math.round(hz / 100) / 10}k` : `${hz}Hz`;
}

/** 单频段列：dB 文案 + 双极竖滑块 + 频率文案；拖动中显示实时 dB，松手提交到 core */
function BandColumn({ band }: { band: EqualizerBand }) {
    const t = useT();
    const [live, setLive] = useState<number | null>(null);
    const gain = live ?? band.gain;
    const dbLabel = formatDb(gain);
    const freqLabel = formatHz(band.centerFreq);
    return (
        <View style={styles.band}>
            <Text
                size="xs"
                weight="bold"
                numberOfLines={1}
                color={gain === 0 ? 'textSecondary' : 'primary'}
            >
                {dbLabel}
            </Text>
            <VerticalSlider
                value={band.gain}
                min={band.minGain}
                max={band.maxGain}
                step={GAIN_STEP}
                baseline={0}
                showBaseline
                height={BAND_HEIGHT}
                onChange={setLive}
                onChangeEnd={v => {
                    setLive(null);
                    audioEffect
                        .setEqualizerBandGain(band.index, v)
                        .catch(() => {});
                }}
                onChangeCancel={() => setLive(null)}
                accessibilityLabel={t('equalizerPanel.a11y.band', {
                    freq: freqLabel,
                })}
                accessibilityValueText={dbLabel}
                style={styles.slider}
            />
            <Text size="xs" color="textSecondary" numberOfLines={1}>
                {freqLabel}
            </Text>
        </View>
    );
}

function EqualizerPanelView() {
    const t = useT();
    const colors = useColors();
    const presetLabel = useEqualizerPresetLabel();
    const available = useEqualizerAvailable();
    const enabled = useEqualizerEnabled();
    const bands = useEqualizerBands();
    const presets = useEqualizerPresets();
    const selected = useEqualizerPreset();

    const reverbAvailable = useAtomValue(reverbAvailableAtom);
    const reverbEnabled = useAtomValue(reverbEnabledAtom);
    const reverbPresetId = useAtomValue(reverbPresetAtom);
    const reverbIntensity = useAtomValue(reverbIntensityAtom);
    const reverbDecayOverride = useAtomValue(reverbDecayAtom);
    const reverbDecay = reverbDecayOverride ?? computeRt60();
    const reverbWetOverride = useAtomValue(reverbWetAtom);
    const reverbWet = reverbWetOverride ?? computeWetDb();
    const reverbHfOverride = useAtomValue(reverbDampingAtom);
    const reverbHf = reverbHfOverride ?? computeHf();
    const reverbPreOverride = useAtomValue(reverbPreDelayAtom);
    const reverbPre = reverbPreOverride ?? computePreDelay();
    const reverbWidthOverride = useAtomValue(reverbWidthAtom);
    const reverbWidth = reverbWidthOverride ?? computeWidth();

    // 入口已按 available 门控；防御性兜底（正常不会打开到此）
    if (!available) {
        return (
            <View style={styles.root}>
                <Text size="xl" weight="bold" lineHeight="tight">
                    {t('equalizerPanel.title')}
                </Text>
                <Text size="sm" color="textSecondary">
                    {t('equalizerPanel.unavailable')}
                </Text>
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.root}
            showsVerticalScrollIndicator={false}
        >
            <View style={styles.header}>
                <View style={styles.headerText}>
                    <Text size="xl" weight="bold" lineHeight="tight">
                        {t('equalizerPanel.title')}
                    </Text>
                    <Text size="sm" color="textSecondary">
                        {t('equalizerPanel.scope')}
                    </Text>
                </View>
                <Switch
                    checked={enabled}
                    onChange={v =>
                        audioEffect.setEqualizerEnabled(v).catch(() => {})
                    }
                    accessibilityLabel={t('equalizerPanel.a11y.toggle')}
                />
            </View>

            <View style={[styles.controls, !enabled && styles.dimmed]}>
                <Text size="sm" color="textSecondary">
                    {t('equalizerPanel.presetLabel')}
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View
                        style={styles.chipsRow}
                        accessibilityRole="radiogroup"
                        accessibilityLabel={t('equalizerPanel.a11y.curveGroup')}
                    >
                        {/* 自定义常驻首位：点它切回上次手调曲线（没调过 / 段数不符则全 0） */}
                        <Chip
                            label={t('equalizerPanel.custom')}
                            selected={selected === null}
                            accessibilityRole="radio"
                            onPress={() =>
                                audioEffect
                                    .applyEqualizerCustom()
                                    .catch(() => {})
                            }
                        />
                        {presets.map(name => (
                            <Chip
                                key={name}
                                label={presetLabel(name)}
                                selected={selected === name}
                                accessibilityRole="radio"
                                onPress={() =>
                                    audioEffect
                                        .applyEqualizerPreset(name)
                                        .catch(() => {})
                                }
                            />
                        ))}
                    </View>
                </ScrollView>

                <View
                    style={[styles.divider, { backgroundColor: colors.border }]}
                />

                {/* 频段横向可滚：段数多于可容纳时滚动，少时 flexGrow 铺满；各列固定等宽 */}
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.bands}
                >
                    {bands.map(band => (
                        <BandColumn key={band.index} band={band} />
                    ))}
                </ScrollView>

                <Button
                    variant="soft"
                    onPress={() => audioEffect.resetEqualizer().catch(() => {})}
                    accessibilityLabel={t('equalizerPanel.a11y.reset')}
                >
                    {t('equalizerPanel.reset')}
                </Button>

                {reverbAvailable ? (
                    <>
                        <View
                            style={[
                                styles.divider,
                                { backgroundColor: colors.border },
                            ]}
                        />
                        <View style={styles.header}>
                            <View style={styles.headerText}>
                                <Text size="lg" weight="bold">
                                    混响
                                </Text>
                                <Text size="sm" color="textSecondary">
                                    {getReverbPreset(reverbPresetId).name}
                                </Text>
                            </View>
                            <Switch
                                checked={reverbEnabled}
                                onChange={v => reverb.setEnabled(v)}
                                accessibilityLabel="混响开关"
                            />
                        </View>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                        >
                            <View
                                style={styles.chipsRow}
                                accessibilityRole="radiogroup"
                            >
                                {REVERB_PRESETS.map(preset => (
                                    <Chip
                                        key={preset.id}
                                        label={preset.name}
                                        selected={reverbPresetId === preset.id}
                                        accessibilityRole="radio"
                                        onPress={() => {
                                            reverb.setPreset(preset.id);
                                            if (!reverbEnabled) {
                                                reverb.setEnabled(true);
                                            }
                                        }}
                                    />
                                ))}
                            </View>
                        </ScrollView>
                        <View style={styles.controls}>
                            <Text size="sm" color="textSecondary">
                                {'混响强度 ' + reverbIntensity + '%'}
                            </Text>
                            <Slider
                                value={reverbIntensity}
                                min={0}
                                max={100}
                                step={1}
                                onChangeEnd={v => reverb.setIntensity(v)}
                                accessibilityLabel="混响强度"
                            />
                            <Text size="sm" color="textSecondary">
                                {'衰减时间 ' + reverbDecay.toFixed(1) + ' 秒'}
                            </Text>
                            <Slider
                                value={reverbDecay}
                                min={0.4}
                                max={6}
                                step={0.1}
                                onChangeEnd={v => reverb.setDecay(v)}
                                accessibilityLabel="混响衰减时间"
                            />
                            <Text size="sm" color="textSecondary">
                                {'湿度 ' + reverbWet.toFixed(1) + ' dB'}
                            </Text>
                            <Slider
                                value={reverbWet}
                                min={-40}
                                max={0}
                                step={0.5}
                                onChangeEnd={v => reverb.setWet(v)}
                                accessibilityLabel="混响湿度"
                            />
                            <Text size="sm" color="textSecondary">
                                {'阻尼 ' + reverbHf.toFixed(2)}
                            </Text>
                            <Slider
                                value={reverbHf}
                                min={1.5}
                                max={3.5}
                                step={0.05}
                                onChangeEnd={v => reverb.setDamping(v)}
                                accessibilityLabel="混响阻尼"
                            />
                            <Text size="sm" color="textSecondary">
                                {'预延迟 ' + Math.round(reverbPre) + ' ms'}
                            </Text>
                            <Slider
                                value={reverbPre}
                                min={0}
                                max={150}
                                step={5}
                                onChangeEnd={v => reverb.setPreDelay(v)}
                                accessibilityLabel="混响预延迟"
                            />
                            <Text size="sm" color="textSecondary">
                                {'宽度 ' + Math.round(reverbWidth * 100) + '%'}
                            </Text>
                            <Slider
                                value={reverbWidth * 100}
                                min={0}
                                max={100}
                                step={5}
                                onChangeEnd={v => reverb.setWidth(v / 100)}
                                accessibilityLabel="混响宽度"
                            />
                            <Button
                                variant="soft"
                                onPress={() => reverb.resetAdvanced()}
                                accessibilityLabel="恢复预设参数"
                            >
                                恢复预设
                            </Button>
                        </View>
                    </>
                ) : null}
            </View>
        </ScrollView>
    );
}

/** 打开音效 / 均衡器面板：全局即时生效，关闭走通用壳（遮罩 / 返回键） */
export const showEqualizerPanel = definePanel<void, void>(EqualizerPanelView);

const styles = StyleSheet.create({
    scroll: {
        flexShrink: 1,
    },
    root: {
        paddingHorizontal: space.lg,
        paddingTop: space.sm,
        gap: space.md,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: space.md,
    },
    headerText: {
        flexShrink: 1,
        gap: space.xs / 2,
    },
    controls: {
        gap: space.md,
    },
    dimmed: {
        opacity: 0.42,
    },
    chipsRow: {
        flexDirection: 'row',
        gap: space.sm,
        paddingRight: space.lg,
    },
    divider: {
        height: StyleSheet.hairlineWidth,
    },
    bands: {
        flexGrow: 1,
        justifyContent: 'space-around',
        paddingVertical: space.sm,
    },
    band: {
        width: BAND_WIDTH,
        alignItems: 'center',
        gap: space.xs,
    },
    // 拖到两端时滑块球溢出轨道半个球（拖动态 11dp），加此留白避免压住上下的 dB / 频率文字
    slider: {
        marginVertical: space.sm,
    },
});
