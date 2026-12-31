input.onButtonEvent(Button.A, input.buttonEventClick(), function () {
    serial.mp3.play(1, 1)
})
serial.mp3.connect(SerialPin.C16, SerialPin.C17)
