
namespace serial // keypad.ts
/*

*/ {
    export namespace key {

        export const enum e_registers {
            // KEYPAD_ID = 0x00,
            // KEYPAD_VERSION1 = 0x01,
            // KEYPAD_VERSION2 = 0x02,
            KEYPAD_BUTTON = 0x03,
            // KEYPAD_TIME_MSB = 0x04,
            // KEYPAD_TIME_LSB = 0x05,
            KEYPAD_UPDATE_FIFO = 0x06,
            // KEYPAD_CHANGE_ADDRESS = 0x07
        }

        let key: key_class = null

        // Initialisierung
        function key_new(i2c = 0x4B) {
            key = new key_class(i2c)
        }

        //% group="Qwiic Keypad 12 Tasten (I²C: 0x4B)" subcategory="Display Keypad" color=#BF007F
        //% block="Keypad angeschlossen" weight=8
        export function connected() {
            if (!key)
                key_new()
            return key.connected()
        }

        //% group="Qwiic Keypad 12 Tasten (I²C: 0x4B)" subcategory="Display Keypad" color=#BF007F
        //% block="Keypad Zeichencode" weight=6
        export function read() {
            if (!key)
                key_new()
            return key.read()
        }

    } // export namespace key

    // ! namespace serial !


    // ========== key_class

    export class key_class {
        private readonly i2c: number
        private i2c_connected: boolean = undefined

        constructor(i2c: number) {
            this.i2c = i2c
        }

        public connected() {
            if (this.i2c_connected === undefined)
                this.read()
            return this.i2c_connected
        }

        public read() {
            let char_code = 0
            if (this.i2c_connected || this.i2c_connected === undefined) {
                this.i2c_connected = pins.i2cWriteBuffer(this.i2c, Buffer.fromArray([key.e_registers.KEYPAD_UPDATE_FIFO, 1]), this.i2c_connected) === 0

                if (this.i2c_connected) {
                    this.i2c_connected = pins.i2cWriteBuffer(this.i2c, Buffer.fromArray([key.e_registers.KEYPAD_BUTTON]), true) === 0
                    if (this.i2c_connected) {
                        let buffer = pins.i2cReadBuffer(this.i2c, 1)
                        //let bu = i2cWriteReadBuffer(i2cKeypad_x4B, Buffer.fromArray([eKeypadRegisters.KEYPAD_BUTTON]), 1)
                        basic.pause(50) // 25 ms is good, more is better
                        if (buffer)
                            char_code = buffer[0]
                    }
                }
            }
            return char_code
        }


    } // export class key_class

} // namespace serial // keypad.ts
