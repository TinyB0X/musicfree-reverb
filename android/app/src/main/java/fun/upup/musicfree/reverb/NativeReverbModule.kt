package `fun`.upup.musicfree.reverb

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.WritableMap
import com.facebook.react.module.annotations.ReactModule
import `fun`.upup.musicfree.specs.NativeReverbSpec

@ReactModule(name = NativeReverbModule.NAME)
class NativeReverbModule(reactContext: ReactApplicationContext) :
    NativeReverbSpec(reactContext) {

    override fun setEnabled(enabled: Boolean) {
        ReverbDsp.setEnabled(enabled)
    }

    override fun setParams(
        wetDb: Double,
        rt60: Double,
        hf: Double,
        diff: Double,
        width: Double,
        pre: Double,
        erDb: Double,
        erSize: Double,
        tcLow: Double,
        tcMid: Double,
        tcHigh: Double,
    ) {
        ReverbDsp.setParams(
            wetDb = wetDb.toFloat(),
            rt60 = rt60.toFloat(),
            hf = hf.toFloat(),
            diff = diff.toFloat(),
            width = width.toFloat(),
            pre = pre.toFloat(),
            erDb = erDb.toFloat(),
            erSize = erSize.toFloat(),
            tcLow = tcLow.toFloat(),
            tcMid = tcMid.toFloat(),
            tcHigh = tcHigh.toFloat(),
        )
    }

    companion object {
        const val NAME = "NativeReverb"
    }
}