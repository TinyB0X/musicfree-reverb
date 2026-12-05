package `fun`.upup.musicfree.reverb

import androidx.annotation.OptIn
import androidx.media3.common.util.UnstableApi

/** 进程级混响 DSP：处理器实例由播放器的 AudioSink 持有，这里只暴露参数入口。 */
@OptIn(UnstableApi::class)
object ReverbDsp {

    /** 交给 DefaultAudioSink 的音频处理器（全局唯一） */
    val processor: ReverbAudioProcessor = ReverbAudioProcessor()

    fun setEnabled(enabled: Boolean) {
        processor.enabled = enabled
        if (!enabled) {
            processor.wetDb = -60f
        }
    }

    fun setParams(
        wetDb: Float,
        rt60: Float,
        hf: Float,
        diff: Float,
        width: Float,
        pre: Float,
        erDb: Float,
        erSize: Float,
        tcLow: Float,
        tcMid: Float,
        tcHigh: Float,
    ) {
        processor.wetDb = wetDb
        processor.rt60 = rt60
        processor.hfDamping = hf
        processor.diffusion = diff
        processor.width = width
        processor.preDelayMs = pre
        processor.erDb = erDb
        processor.erSize = erSize
        processor.tcLow = tcLow
        processor.tcMid = tcMid
        processor.tcHigh = tcHigh
        processor.tcDirty = true
    }

    fun snapshot(): Map<String, Any> = mapOf(
        "enabled" to processor.enabled,
        "wetDb" to processor.wetDb,
        "rt60" to processor.rt60,
        "frames" to processor.processedFrames,
        "sampleRate" to processor.lastSampleRate,
        "channels" to processor.lastChannels,
        "inRms" to processor.lastInRms,
        "outRms" to processor.lastOutRms,
        "wetRms" to processor.lastWetRms,
    )
}
