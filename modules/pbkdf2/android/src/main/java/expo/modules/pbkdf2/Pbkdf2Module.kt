package expo.modules.pbkdf2

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec
import kotlin.experimental.xor

/**
 * PBKDF2-HMAC-SHA256 (RFC 8018) for one 32-byte block, on top of the platform's HMAC.
 * Works on raw UTF-8 bytes, because PBEKeySpec's handling of non-ASCII passwords varies by provider.
 */
class Pbkdf2Module : Module() {
  override fun definition() = ModuleDefinition {
    Name("Pbkdf2")

    AsyncFunction("deriveSha256Hex") { password: String, saltHex: String, iterations: Int ->
      require(password.isNotEmpty() && iterations > 0) { "Invalid key derivation input" }
      val salt = saltHex.chunked(2).map { it.toInt(16).toByte() }.toByteArray()
      val mac = Mac.getInstance("HmacSHA256").apply { init(SecretKeySpec(password.toByteArray(Charsets.UTF_8), "HmacSHA256")) }
      var u = mac.doFinal(salt + byteArrayOf(0, 0, 0, 1))
      val key = u.copyOf()
      repeat(iterations - 1) {
        u = mac.doFinal(u)
        for (i in key.indices) key[i] = key[i] xor u[i]
      }
      key.joinToString("") { "%02x".format(it) }
    }
  }
}
