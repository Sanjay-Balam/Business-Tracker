package expo.modules.receiptprinter

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothClass
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothSocket
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.IOException
import java.util.UUID

/** Serial Port Profile: the classic-Bluetooth channel receipt printers listen on. */
private val SPP_UUID: UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")

/** Android's own search stops after about 12 s; this is a backstop. */
private const val SCAN_LIMIT_MS = 15_000L

class PrinterException(code: String, message: String, cause: Throwable? = null) : CodedException(code, message, cause)

/**
 * Finds, pairs and prints to Bluetooth receipt printers (ESC/POS over classic Bluetooth).
 * A printer is addressed by its MAC address, which comes from the device list, never typed.
 */
@SuppressLint("MissingPermission") // adapter() checks the permissions before any Bluetooth call
class ReceiptPrinterModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private fun granted(permission: String) = context.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED

  private fun adapter(scan: Boolean = false): BluetoothAdapter {
    val adapter = (context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager)?.adapter
      ?: throw PrinterException("ERR_NO_BLUETOOTH", "This phone has no Bluetooth.")
    val missing = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      !granted(Manifest.permission.BLUETOOTH_CONNECT) || (scan && !granted(Manifest.permission.BLUETOOTH_SCAN))
    } else {
      scan && !granted(Manifest.permission.ACCESS_FINE_LOCATION)
    }
    if (missing) throw PrinterException("ERR_PERMISSION", "Allow Salesbook to use \"Nearby devices\" in Android settings.")
    if (!adapter.isEnabled) throw PrinterException("ERR_BLUETOOTH_OFF", "Bluetooth is off. Turn it on and try again.")
    return adapter
  }

  private fun describe(device: BluetoothDevice) = mapOf(
    "name" to (device.name ?: device.address),
    "address" to device.address,
    // Receipt printers report the "imaging" device class.
    "printer" to (device.bluetoothClass?.majorDeviceClass == BluetoothClass.Device.Major.IMAGING),
    "paired" to (device.bondState == BluetoothDevice.BOND_BONDED),
  )

  override fun definition() = ModuleDefinition {
    Name("ReceiptPrinter")

    Function("pairedDevices") {
      adapter().bondedDevices.map(::describe)
    }

    // Searches for nearby Bluetooth devices (about 12 s) and resolves with the named ones it found.
    AsyncFunction("scan") { promise: Promise ->
      val adapter = adapter(scan = true)
      val found = LinkedHashMap<String, Map<String, Any>>()
      val handler = Handler(Looper.getMainLooper())
      var done = false
      lateinit var receiver: BroadcastReceiver

      fun finish() {
        if (done) return
        done = true
        handler.removeCallbacksAndMessages(null)
        try {
          context.unregisterReceiver(receiver)
        } catch (_: IllegalArgumentException) {
        }
        adapter.cancelDiscovery()
        promise.resolve(found.values.toList())
      }

      receiver = object : BroadcastReceiver() {
        override fun onReceive(c: Context, intent: Intent) {
          when (intent.action) {
            BluetoothDevice.ACTION_FOUND -> {
              val device = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE, BluetoothDevice::class.java)
              } else {
                @Suppress("DEPRECATION")
                intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE)
              }
              // Unnamed devices (phones' hidden radios, beacons) are not printers anyone could pick.
              if (device?.name != null) found[device.address] = describe(device)
            }
            BluetoothAdapter.ACTION_DISCOVERY_FINISHED -> finish()
          }
        }
      }
      val filter = IntentFilter().apply {
        addAction(BluetoothDevice.ACTION_FOUND)
        addAction(BluetoothAdapter.ACTION_DISCOVERY_FINISHED)
      }
      // Exported: these broadcasts come from the Bluetooth app, not from Salesbook.
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        context.registerReceiver(receiver, filter, Context.RECEIVER_EXPORTED)
      } else {
        context.registerReceiver(receiver, filter)
      }
      if (adapter.isDiscovering) adapter.cancelDiscovery()
      if (!adapter.startDiscovery()) {
        done = true
        context.unregisterReceiver(receiver)
        promise.reject(PrinterException("ERR_SCAN", "Couldn't search for Bluetooth devices. Try again."))
        return@AsyncFunction
      }
      handler.postDelayed({ finish() }, SCAN_LIMIT_MS)
    }

    // Starts Android's pairing (it shows its own PIN prompt). Printing also pairs on first connect.
    Function("pair") { address: String ->
      val device = adapter().getRemoteDevice(checkedAddress(address))
      if (device.bondState != BluetoothDevice.BOND_BONDED) device.createBond()
    }

    // Runs off the UI thread, so the blocking connect and write are fine here.
    AsyncFunction("print") { address: String, data: List<Int> ->
      val adapter = adapter()
      val bytes = ByteArray(data.size) { data[it].toByte() }
      var socket: BluetoothSocket? = null
      try {
        adapter.cancelDiscovery() // an active search slows the connection down
        socket = connect(adapter.getRemoteDevice(checkedAddress(address)))
        socket.outputStream.write(bytes)
        socket.outputStream.flush()
        // Closing straight after the write can cut off the end of the receipt on cheap printers.
        Thread.sleep(800L + bytes.size / 10)
      } catch (e: IOException) {
        throw PrinterException("ERR_PRINT", "Couldn't reach the printer. Check it is on, has paper and is close to the phone.", e)
      } finally {
        try {
          socket?.close()
        } catch (_: IOException) {
        }
      }
    }
  }

  private fun checkedAddress(address: String): String {
    val mac = address.uppercase()
    if (!BluetoothAdapter.checkBluetoothAddress(mac)) throw PrinterException("ERR_ADDRESS", "$address is not a valid MAC address.")
    return mac
  }

  private fun connect(device: BluetoothDevice): BluetoothSocket {
    val secure = device.createRfcommSocketToServiceRecord(SPP_UUID)
    return try {
      secure.connect()
      secure
    } catch (e: IOException) {
      secure.close()
      // Some cheap printers only accept an unauthenticated connection.
      device.createInsecureRfcommSocketToServiceRecord(SPP_UUID).also { it.connect() }
    }
  }
}
