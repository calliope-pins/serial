namespace serial { // serialmp3.ts
    /*
Hier sind die wichtigsten Quellen zum Nachschlagen der Hex-Befehle und Rückgabewerte:
• Offizielles Chip-Datenblatt (PDF): Das originale YX5300-24SS Datasheet V1.0 (GitHub) beschreibt den Chip selbst inklusive Pinout und des kompletten seriellen Protokolls.
https://github.com/0xcafed00d/yx5300/blob/master/docs/YX5300-24SS%20Datasheet%20V1.0.pdf

• Modul-Handbuch (PDF): Das Catalex Serial MP3 Player Manual (PDF) erklärt speziell die fertige Platine (Pins, Spannungsversorgung 3,2–5,2 V, 9600 Baud) und listet alle 10-Byte-Befehlspakete mit Beispielen auf.
https://geekmatic.in.ua/pdf/Catalex_MP3_board.pdf

• Deutsche Übersicht & Befehlsreferenz: Auf Makershop.de (YX5300/YX6300 Modul) findest du ein deutsches Datenblatt, ein Tutorial sowie eine direkte Befehlsreferenz als PDF.
https://www.makershop.de/module/audio/yx5300-mp3/

• Praxistipps & SD-Karten-Struktur: Eine sehr gute Erklärung (inklusive typischer Stolperfallen bei der Ordnerstruktur 01/001xxx.mp3) bietet Wolles Elektronikkiste. [1] (https://geekmatic.in.ua/pdf/Catalex_MP3_board.pdf), [2] (https://github.com/0xcafed00d/yx5300/blob/master/docs/YX5300-24SS%20Datasheet%20V1.0.pdf), [3] (https://www.makershop.de/module/audio/yx5300-mp3/), [4] (https://wolles-elektronikkiste.de/en/mp3-player-yx5300)
https://wolles-elektronikkiste.de/en/mp3-player-yx5300

Die wichtigsten Eckdaten aus dem Datenblatt auf einen Blick

• Kommunikation: UART TTL (3,3 V / 5 V kompatibel), fest auf 9600 Baud.
• Befehlsformat (10 Bytes): 7E FF 06 [CMD] [FEEDBACK] [DAT1] [DAT2] [CS_H] [CS_L] EF (wobei die 2-Byte-Checksumme CS_H/CS_L bei vielen Modulen optional ist, weshalb oft auch 8-Byte-Pakete ohne Checksumme akzeptiert werden).
• Dateisystem: FAT16 oder FAT32 (Micro-SD bis 32 GB), Ordner zweistellig (01 bis 99), Dateien dreistellig beginnend (001...mp3 bis 255...mp3). [1] (https://wolles-elektronikkiste.de/en/mp3-player-yx5300), [2] (https://geekmatic.in.ua/pdf/Catalex_MP3_board.pdf), [3] (https://envistiamall.com/es/blogs/learn/yx5300-uart-ttl-serial-control-mp3-music-player-module-user-guide), [4] (https://forum.arduino.cc/t/serial-mp3-player-yx5300/1019813)

    */
    //let q_deviceState: iDeviceState = undefined

    //let q_playlist2: number[] = null // [0, 0, 0, 0, 0, 0, 0, 0]
    //let q_playlist_index: number
    //let q_edit_index: number

    //const MICROBIT_MAKERBIT_MP3_TRACK_STARTED_ID = 756
    //const MICROBIT_MAKERBIT_MP3_TRACK_COMPLETED_ID = 757

    //let q_folder = 1    // Ordner
    //let q_track = 1     // Titel
    //let q_volume = 30   // Lautstärke
    //let q_repeatMode: eMp3Repeat = eMp3Repeat.einmal // bei playMp3TrackFromFolder-Block gespeichert; einmal=0, wiederholen=1, folder=2, playlist=4
    // export let q_lastResponseType: YX5300.ResponseType = 0 // != 0 -> Anzeige aktualisieren, wird danach auf 0 gesetzt
    //playMode= ePlayMode.Track,
    //repeat= eMp3Repeat.einmal,
    // let q_maxTracksInFolder = YX5300.MAX_TRACKS_PER_FOLDER // max bei PLAY_NEXT_TRACK; bei TrackNotFound auf q_track gesetzt und bei playMp3TrackFromFolder auf 255
    //  let q_previousTrackCompletedResponse = -1// verhindert doppelte TrackCompleted Responsen vom MP3 Modul
    //lastTrackEventValue= 0,
    //isPlaying= false,

    // let q_playStatus = 0 // 0 Stopped, 1 Playing, 2 Paused; Ergebnis von QUERY_STATUS; nur für mp3Status-Block
    // let q_sdCardReady = 0 // 0 nicht bereit 2 SD bereit (1 wäre USB Stick); Ergebnis von INIT; nur für mp3Status-Block

    // QUERY bedeutet - es kommt eine Response mit dem CommandCode
    // let q_QUERY_VOLUME = 0 // 
    // let q_QUERY_TOTAL_TRACK_COUNT = 0
    // let q_QUERY_TRACK = 0
    // let q_QUERY_FOLDER_TRACK_COUNT = 0
    // let q_QUERY_FOLDER_COUNT = 0

    // ========== group="MP3 beim Start" subcategory="MP3" color=#000080

    let mp3: mp3_class = null


    //% group="Serial MP3 Player YX6300" subcategory="MP3 Player" color=#000080
    //% block="MP3 Player RX %rx TX %tx" weight=8
    //% rx.defl=DigitalPin.C16 tx.defl=DigitalPin.C17
    export function mp3_connect(rx: DigitalPin, tx: DigitalPin): void {
        mp3 = new mp3_class(rx as number, tx as number)

        //mp3.send_command(YX5300.reset()) // ergänzt
        //basic.pause(800) // control.waitMicros(3000000) // 3s
        mp3.send_command(YX5300.selectDeviceTfCard())
        basic.pause(200) // control.waitMicros(500 * 1000) // 0,5s

        //mp3_run_command(e_mp3_command.RESET)    // Block

        mp3.send_command(YX5300.unmute())
        mp3_set_volume(30)                      // Block
        //basic.showNumber(0)
        /* 
                serial.redirect(mp3RX as number, mp3TX as number, BaudRate.BaudRate9600)
                serial.setRxBufferSize(32)
                basic.pause(100)
        
                q_playlist_index = 0
                q_edit_index = 0
                if (!q_playlist2) {
                    q_playlist2 = [0, 0, 0, 0, 0, 0, 0, 0]
                    control.inBackground(readSerial2)  //basic.forever(readSerial2) //
                }
        
                //if (!q_deviceState) {
                //    basic.forever(readSerial2)
                //    //control.inBackground(readSerial)
                //}
        
              
        
                runMp3Command(eMp3Command.RESET)
                //sendCommand(YX5300.selectDeviceTfCard())
                //control.waitMicros(500 * 1000)
                //sendCommand(YX5300.stop())
                //sendCommand(YX5300.queryStatus())
        
                sendCommand(YX5300.unmute())
                setMp3Volume(30) */
    }

    //% group="Serial MP3 Player YX6300" subcategory="MP3 Player" color=#000080
    //% block="Lautstärke %volume" weight=6
    //% volume.min=0 volume.max=30 volume.defl=20
    export function mp3_set_volume(volume: number): void {
        if (mp3 && volume >= 0 && volume <= 30) {
            mp3.volume = volume
            mp3.send_command(YX5300.setVolume(volume))
        }
    }

    //% group="Serial MP3 Player YX6300" subcategory="MP3 Player" color=#000080
    //% block="Simulator" weight=1
    export function simulator() {
        return "€".charCodeAt(0) == 8364
    }

    export const enum e_mp3_status {
        Ordner,
        Titel,
        //% block="Lautstärke"
        Volume,

        //% block="SD Karte bereit (=2)"
        sdCardReady,
        //% block="Abspielstatus (=1 Playing)"
        playStatus,
        /* 
                // QUERY bedeutet - es kommt eine Response mit dem CommandCode
                //% block="4e Anzahl Titel im Ordner:"
                qFOLDER_TRACK_COUNT,
                //% block="43 Lautstärke"
                qVOLUME,
                //% block="48 Anzahl Audiodateien auf der SD Karte"
                qTOTAL_TRACK_COUNT,
                //% block="4c globaler FAT-Dateiindex auf der SD Karte"
                qTRACK,
                //% block="4f Anzahl Ordner, Unterordner auf der SD Karte"
                qFOLDER_COUNT */
    }

    //% group="Serial MP3 Player YX6300" subcategory="MP3 Player" color=#000080
    //% block="MP3 %e || Ordner %ordner" weight=4
    //% ordner.min=1 ordner.max=99 ordner.defl=1
    export function mp_status(e: e_mp3_status, ordner?: number): number {
        switch (e) {
            case e_mp3_status.Ordner:
                return mp3.folder
            case e_mp3_status.Titel:
                return mp3.track
            case e_mp3_status.Volume:
                return mp3.volume

            case e_mp3_status.sdCardReady:
                //const r = q_deviceState ? q_deviceState.sdCardReady : false
                //return r ? 1 : 0
                return mp3.sdcard_ready

            case e_mp3_status.playStatus:
                return mp3.play_status


            // QUERY bedeutet - es kommt eine Response mit dem CommandCode
            /* case eMp3Status.qVOLUME:
                sendCommand(YX5300.queryVolume())
                basic.pause(100)
                return q_QUERY_VOLUME

            case eMp3Status.qTOTAL_TRACK_COUNT:
                sendCommand(YX5300.queryTotalTrackCount())
                basic.pause(100)
                return q_QUERY_TOTAL_TRACK_COUNT

            case eMp3Status.qTRACK:
                sendCommand(YX5300.queryTrack())
                basic.pause(100)
                return q_QUERY_TRACK

            case eMp3Status.qFOLDER_TRACK_COUNT:
                if (ordner === undefined)
                    ordner = mp3.folder
                sendCommand(YX5300.queryFolderTrackCount(ordner))
                basic.pause(100)
                return q_QUERY_FOLDER_TRACK_COUNT

            case eMp3Status.qFOLDER_COUNT:
                sendCommand(YX5300.queryFolderCount())
                basic.pause(100)
                return q_QUERY_FOLDER_COUNT
 */
            default:
                return 0
        }
    }



    // ========== group="MP3 Kommandos" subcategory="MP3 Player" color=#000080

    // group="MP3 Kommandos" subcategory="MP3 Player" color=#000080 deprecated=1
    // block="spiele Ordner %ordner Titel %titel und warte bis Titelende" weight=49
    // ordner.min=1 ordner.max=99 titel.min=1 titel.max=255
    /* export function playMp3Track(ordner: number, titel: number): void {
        playMp3TrackFromFolder(ordner, titel, eMp3Repeat.einmal)
        while (q_deviceState.isPlaying) {
            basic.pause(250)
            sendCommand(YX5300.queryStatus())
            basic.pause(250)
        }
    } */



    export const enum e_mp3_repeat {
        einmal = 0,
        wiederholen = 1,
        // block="warte bis Titelende"
        folder = 2,
        playlist = 4
    }


    //% group="MP3 Kommandos" subcategory="MP3 Player" color=#000080
    //% block="spiele Ordner %ordner Titel %titel || %repeat" weight=48
    //% ordner.min=1 ordner.max=99 ordner.defl=1 titel.min=1 titel.max=255 titel.defl=1
    //% e_mp3_repeat.defl=eMp3Repeat.einmal
    export function mp3_play_track(ordner: number, titel: number, repeat = e_mp3_repeat.einmal): void {
        if (repeat === e_mp3_repeat.playlist) {
            mp3.play_index = 0
            mp3.folder = Math.idiv(mp3.playlist[mp3.play_index], 1000)   // 0 xx___ Ordner bis 99
            mp3.track = mp3.playlist[mp3.play_index] % 1000              // 1 __xxx Track bis 255
            //basic.showNumber(65255 % 1000)
            //basic.showNumber(Math.idiv(65255, 1000))
        } else {
            mp3.folder = ordner
            mp3.track = Math.min(Math.max(titel, 1), YX5300.MAX_TRACKS_PER_FOLDER)
        }

        //q_playMode = (titel == 0) ? ePlayMode.Folder : ePlayMode.Track // ePlayMode.Track
        //q_repeat = repeat & 0x01
        mp3.max_tracks_in_folder = YX5300.MAX_TRACKS_PER_FOLDER
        basic.showNumber(titel)
        mp3.play_track() //    playTrackOnDevice()//q_deviceState
        //if (repeat == eMp3Repeat.wait)
        //    while (q_deviceState.isPlaying) {
        //        basic.pause(250)
        //        sendCommand(YX5300.queryStatus())
        //        basic.pause(250)
        //    }
    }

    //% group="MP3 Kommandos" subcategory="MP3 Player" color=#000080
    //% block="spiele Ordner %ordner ab Titel %titel" weight=47
    //% ordner.min=1 ordner.max=99 ordner.defl=1 titel.min=1 titel.max=255 titel.defl=1
    /* export function playMp3Folder(ordner: number, titel: number): void {
        q_deviceState.track = Math.min(Math.max(titel, 1), YX5300.MAX_TRACKS_PER_FOLDER)
        q_deviceState.folder = ordner
        q_deviceState.playMode = ePlayMode.Folder
        q_deviceState.repeat = eMp3Repeat.einmal //repeat & 0x01
        q_deviceState.maxTracksInFolder = YX5300.MAX_TRACKS_PER_FOLDER
        playTrackOnDevice()//q_deviceState
    } */



    //% group="MP3 Kommandos" subcategory="MP3 Player" color=#000080
    //% block="MP3 %command" weight=45
    export function mp3_run_command(command: e_mp3_command): void {
        switch (command) {
            case e_mp3_command.PLAY_NEXT_TRACK:
                if (mp3.track < mp3.max_tracks_in_folder) {
                    mp3.track += 1
                    //if (q_deviceState.playMode === ePlayMode.Track)
                    //    q_deviceState.repeat = eMp3Repeat.einmal
                    mp3.play_track() //   playTrackOnDevice()//q_deviceState
                }
                break
            case e_mp3_command.PLAY_PREVIOUS_TRACK:
                if (mp3.track > 1)
                    mp3.track -= 1
                //if (q_deviceState.playMode === ePlayMode.Track)
                //    q_deviceState.repeat = eMp3Repeat.einmal
                mp3.play_track() // playTrackOnDevice() //q_deviceState
                break
            case e_mp3_command.INCREASE_VOLUME:
                mp3_set_volume(mp3.volume + 1)
                break
            case e_mp3_command.DECREASE_VOLUME:
                mp3_set_volume(mp3.volume - 1)
                break
            case e_mp3_command.PAUSE:
                mp3.send_command(YX5300.pause())
                break
            case e_mp3_command.RESUME:
                mp3.send_command(YX5300.resume())
                break
            case e_mp3_command.STOP:
                mp3.play_status = 0 // 0 Stopped, 1 Playing, 2 Paused
                mp3.send_command(YX5300.stop())
                break
            case e_mp3_command.MUTE:
                mp3.send_command(YX5300.mute())
                break
            case e_mp3_command.UNMUTE:
                mp3.send_command(YX5300.unmute())
                break

            case e_mp3_command.RANDOM:
                mp3.send_command(YX5300.playRandom()) // ergänzt
                break
            case e_mp3_command.RESET:
                mp3.send_command(YX5300.reset()) // ergänzt
                basic.pause(800) // control.waitMicros(3000000) // 3s
                mp3.send_command(YX5300.selectDeviceTfCard())
                basic.pause(200) // control.waitMicros(500 * 1000) // 0,5s
                break
        }
    }

    /* function sendCommand(command: Buffer): void {
        serial.writeBuffer(command)
        basic.pause(YX5300.REQUIRED_PAUSE_BETWEEN_COMMANDS_MILLIS) // control.waitMicros(1000 * YX5300.REQUIRED_PAUSE_BETWEEN_COMMANDS_MILLIS)
    } */


    // ========== 

    //% group="MP3 Kommandos" subcategory="MP3 Player" color=#000080
    //% block="Playlist %index Ordner %ordner Titel %titel" weight=3
    //% index.min=0 index.max=7 index.defl=0
    //% ordner.min=1 ordner.max=99 ordner.defl=1 titel.min=1 titel.max=255 titel.defl=1
    export function mp3_set_playlist(index: number, ordner: number, titel: number) {
        if (index >= 0 && index < mp3.playlist.length)
            mp3.playlist[index] = ordner * 1000 + titel
    }

    //% group="MP3 Kommandos" subcategory="MP3 Player" color=#000080
    //% block="Playlist[]" weight=2
    export function mpe_get_playlist() {
        return mp3.playlist
    }




    // ========== group="MP3 Ereignisse" subcategory="MP3 Player" color=#000080

    //let onMp3TrackStartedEventHandler: (ordner: number, titel: number) => void

    //% group="MP3 Ereignisse" subcategory="MP3 Player" color=#000080
    //% block="wenn MP3 Titel beginnt" weight=6
    //% draggableParameters=reporter
    export function mp3_onTrackStartedEvent(cb: (ordner: number, titel: number) => void) {
        mp3.onTrackStartedEventHandler = cb
    }


    //let onMp3TrackCompletedEventHandler: (ordner: number, titel: number) => void

    //% group="MP3 Ereignisse" subcategory="MP3 Player" color=#000080
    //% block="wenn MP3 Titel endet" weight=5
    //% draggableParameters=reporter
    export function mp3_onTrackCompletedEvent(cb: (ordner: number, titel: number) => void) {
        mp3.onTrackCompletedEventHandler = cb
    }


    //export let onMp3DisplayEventHandler: (zeile: number, von: number, bis: number, text: string) => void

    //% group="MP3 Ereignisse" subcategory="MP3 Player" color=#000080
    //% block="Display" weight=4
    //% draggableParameters=reporter
    export function mp3_onDisplayEvent(cb: (zeile: number, von: number, bis: number, text: string) => void) {
        mp3.onDisplayEventHandler = cb
    }



    //% group="MP3 Ereignisse" subcategory="MP3 Player" color=#000080
    //% block="Display Playlist" weight=3
    export function display_playlist() {
        if (mp3.onDisplayEventHandler) {
            //onMp3DisplayEventHandler(0, 9, 15, control.millis().toString())
            //basic.showNumber(q_playlist2.length)
            for (let zeile = 0; zeile < mp3.playlist.length; zeile++) {
                const text = ((zeile === mp3.play_index) ? "*" : " ")   // 1 Zeichen
                    + zeile.toString()                                  // 1 Zeichen 0..7
                    + ((zeile === mp3.edit_index) ? "*" : " ")            // 1 Zeichen

                //if (zeile === q_playlist_index)
                //    onMp3DisplayEventHandler(zeile, 0, 1, "*")

                //onMp3DisplayEventHandler(zeile, 1, 1, zeile.toString())
                // text += (zeile === q_edit_index) ? "*" : " " // 1 Zeichen


                if (mp3.playlist[zeile]) {
                    let zahl = mp3.playlist[zeile].toString()
                    //text += "     ".substr(0, 5 - zahl.length) + zahl // 5 Zeichen
                    mp3.onDisplayEventHandler(zeile, 0, 7, text + "     ".substr(0, 5 - zahl.length) + zahl)

                    //onMp3DisplayEventHandler(zeile, 3, 7, q_playlist2[zeile].toString())
                } else {
                    //text += "     " // 5 Zeichen
                    mp3.onDisplayEventHandler(zeile, 0, 7, text + "     ")
                    // onMp3DisplayEventHandler(zeile, 0, 1, zeile.toString())

                }
                /*
                                if (zeile == 0)
                                    text += control.millis().toString()
                 */
                //i2c.oled_write_text(zeile, 0, 15, text)
                //onMp3DisplayEventHandler(zeile, 0, 15, text)

                //i2c.oled_write_text(Index, 0, 1, Index, i2c.oled_align.right)
                //i2c.oled_write_text(Index, 3, 7, serial.getPlaylist()[Index], i2c.oled_align.right)
            }
        }
    }


    //% group="MP3 Ereignisse" subcategory="MP3 Player" color=#000080
    //% block="Display aktualisieren" weight=2
    export function display_changed() {
        if (mp3.last_response_type > 0) {
            mp3.last_response_type = 0
            return true
        } else
            return false
    }

    /* 
    
        // group="MP3 Ereignisse" subcategory="MP3 Player" color=#000080
        // block="wenn MP3 Titel beginnt" weight=2
        export function onMp3TrackStarted(handler: () => void) {
            control.onEvent(
                MICROBIT_MAKERBIT_MP3_TRACK_STARTED_ID,
                EventBusValue.MICROBIT_EVT_ANY,
                () => {
                    const value = control.eventValue()
                    basic.pause(10) // defer call so that the 2nd track completion event can be processed before
                    q_deviceState.lastTrackEventValue = value
                    handler()
                }
            )
        }
    
        // group="MP3 Ereignisse" subcategory="MP3 Player" color=#000080
        // block="wenn MP3 Titel endet" weight=1
        export function onMp3TrackCompleted(handler: () => void) {
            control.onEvent(
                MICROBIT_MAKERBIT_MP3_TRACK_COMPLETED_ID,
                EventBusValue.MICROBIT_EVT_ANY,
                () => {
                    const value = control.eventValue()
                    basic.pause(10) // defer call so that the 2nd track completion event can be processed before
                    q_deviceState.lastTrackEventValue = value
                    handler()
                }
            )
        }
     */



    // ========== ENUMs

    export const enum e_mp3_command {
        //% block="spiele nächsten Titel"
        PLAY_NEXT_TRACK,
        //% block="spiele vorherigen Titel"
        PLAY_PREVIOUS_TRACK,
        //% block="Lautstärke erhöhen"
        INCREASE_VOLUME,
        //% block="Lautstärke senken"
        DECREASE_VOLUME,
        //% block="pausieren"
        PAUSE,
        //% block="fortsetzen"
        RESUME,
        //% block="stoppen"
        STOP,
        //% block="stumm schalten"
        MUTE,
        //% block="laut schalten"
        UNMUTE,
        //% block="spiele zufälligen Titel"
        RANDOM,
        RESET,

        //QUERY_VOLUME,
        //QUERY_TRACK,
        //QUERY_FOLDER_TRACK_COUNT,
        //QUERY_FOLDER_COUNT
    }

    //const enum ePlayMode {
    //    Track = 0,
    //    Folder = 1,
    //}



    // ========== interface iDeviceState

    /* interface iDeviceState {
        track: uint16;
        folder: uint8;
        repeatMode: eMp3Repeat,
        //playMode: ePlayMode;
        //repeat: eMp3Repeat;
        maxTracksInFolder: uint8;
        volume: uint8;
        previousTrackCompletedResponse: int16;
        //lastTrackEventValue: uint16;
        playStatus: uint8; //  isPlaying: boolean;

        sdCardReady: number; //boolean;

        QUERY_VOLUME: uint16;
        QUERY_TOTAL_TRACK_COUNT: uint16;
        QUERY_TRACK: uint16;
        QUERY_FOLDER_TRACK_COUNT: uint16;
        QUERY_FOLDER_COUNT: uint16
    } */


    /*   let rxQueue: number[] = []
  
      function nextByte(): number {
          while (rxQueue.length == 0) {
              const buf: Buffer = serial.readBuffer(0)// Buffer.create(0) //
              if (buf && buf.length > 0) {
                  for (let i = 0; i < buf.length; i++) {
                      rxQueue.push(buf[i])//(0) //
                  }
                  basic.pause(50)
              }
              else
                  basic.pause(50)
          }
          return rxQueue.shift()
      }
  
      function readUntilResponseStart(): void {
          let startFound = false
          while (true) {
              const c = nextByte()
              if (c === YX5300.ResponseType.RESPONSE_START_BYTE)
                  startFound = true
              else if (startFound && c === YX5300.ResponseType.RESPONSE_VER_BYTE)
                  return
              else
                  startFound = false
          }
      } */

    /*   function readSerial2() {
          while (true) {
              // 1. Blockierend auf genau 1 Byte warten (verhindert auch gleich den CPU-Absturz!)
              const start_buffer = serial.readBuffer(1)
  
              // 2. Prüfen, ob es das Start-Byte 0x7E (126) vom YX5300 ist
              if (start_buffer.length > 0 && start_buffer[0] == 0x7E) {
                  // 3. Die restlichen 9 Bytes des Pakets abholen
                  const rest_buffer = serial.readBuffer(9)
  
                  // 4. Prüfen, ob das End-Byte (Index 8 im Rest = 10. Byte) 0xEF (239) ist
                  if (rest_buffer.length == 9 && rest_buffer[8] == 0xEF) {
                      const responseType: YX5300.ResponseType = rest_buffer[2] // Das eigentliche Command-Byte (z. B. 0x3D = Track beendet)
                      const datenHigh = rest_buffer[4]
                      const datenLow = rest_buffer[5]
  
                      // Hier das gültige Paket verarbeiten oder in deine Queue (Array) pushen!
                      handleResponse2(responseType, datenHigh, datenLow)
  
                  }
  
              }
  
              //display_playlist()
              basic.pause(100)
          }
      } */


    /*   // Endlosschleife inBackground
      function readSerial() {
          serial.setRxBufferSize(32)
  
          const buffer = Buffer.create(10) //: Buffer = pins.createBuffer(10)
          buffer[0] = YX5300.ResponseType.RESPONSE_START_BYTE
          buffer[1] = YX5300.ResponseType.RESPONSE_VER_BYTE
  
          //readUntilResponseStart()
  
          while (true) {
              readUntilResponseStart()
  
              for (let offset = 2; offset < 10; offset++) {
                  const c: number = nextByte() //0// 
  
                  //if (c == YX5300.ResponseType.RESPONSE_START_BYTE) {
                  //    // Vorheriges Paket war unvollständig! Neu synchronisieren:
                  //    offset = 0 // danach prüft nextByte() auf RESPONSE_VER_BYTE
                  //    break
                  //}
                  if (c !== undefined)
                      buffer[offset] = c
  
                  //buffer[offset] = nextByte()
              }
  
              handleResponse(YX5300.decodeResponseBuffer(buffer))
          }
      } */
    /* 
        function handleResponse2(responseType: YX5300.ResponseType, datenHigh: number, datenLow: number) {
            // let kommando = rest[2] // Das eigentliche Command-Byte (z. B. 0x3D = Track beendet)
            // let datenHigh = rest[4]
            // let datenLow = rest[5]
            const payload = (datenHigh << 8) | datenLow
            switch (responseType) {
                case YX5300.ResponseType.TRACK_NOT_FOUND:
                    handleResponseTrackNotFound()
                    break
                case YX5300.ResponseType.TRACK_COMPLETED:
                    handleResponseTrackCompleted(payload) // control.raiseEvent(MICROBIT_MAKERBIT_MP3_TRACK_COMPLETED_ID, q_deviceState.track)
                    break
    
                case YX5300.ResponseType.INIT:
                    q_sdCardReady = datenLow // response.payload
                    //q_deviceState.sdCardReady = (response.payload & 0x02) == 0x02
                    break
    
                // QUERY bedeutet - es kommt eine Response mit dem CommandCode
                case YX5300.ResponseType.QUERY_STATUS:
                    // The data high bytes contains the file store (TF/SD Karte is 2). 0 kein Medium, 1 USB-Stick, 2 SD/TF Karte, 0x10 Sleep-Modus
                    // The data low byte contains the playback status: stopped=0, playing=1, paused=2.
                    q_playStatus = datenLow // 0 Stopped, 1 Playing, 2 Paused // response.payload & 0xFF
                    //q_deviceState.isPlaying = (response.payload & 0xFF) == 1
                    //handleResponseStatus(response)
                    break
    
                case YX5300.ResponseType.QUERY_VOLUME:
                    q_QUERY_VOLUME = datenLow // response.payload
                    break
    
                case YX5300.ResponseType.QUERY_TOTAL_TRACK_COUNT:
                    q_QUERY_TOTAL_TRACK_COUNT = payload // response.payload
                    break
                case YX5300.ResponseType.QUERY_TRACK:
                    q_QUERY_TRACK = payload // response.payload
                    break
                case YX5300.ResponseType.QUERY_FOLDER_TRACK_COUNT:
                    q_QUERY_FOLDER_TRACK_COUNT = payload // response.payload
                    break
    
                case YX5300.ResponseType.QUERY_FOLDER_COUNT:
                    q_QUERY_FOLDER_COUNT = payload // response.payload
                    break
            }
    
        } */

    /* function handleResponse(response: YX5300.Response) {
        if (q_deviceState) {
            switch (response.type) {
                case YX5300.ResponseType.TRACK_NOT_FOUND:
                    handleResponseTrackNotFound()//response
                    break
                case YX5300.ResponseType.TRACK_COMPLETED:
                    handleResponseTrackCompleted(response.payload) // control.raiseEvent(MICROBIT_MAKERBIT_MP3_TRACK_COMPLETED_ID, q_deviceState.track)
                    break

                case YX5300.ResponseType.INIT:
                    q_deviceState.sdCardReady = response.payload
                    //q_deviceState.sdCardReady = (response.payload & 0x02) == 0x02
                    break

                // QUERY bedeutet - es kommt eine Response mit dem CommandCode
                case YX5300.ResponseType.QUERY_STATUS:
                    // The data high bytes contains the file store (TF/SD Karte is 2). 0 kein Medium, 1 USB-Stick, 2 SD/TF Karte, 0x10 Sleep-Modus
                    // The data low byte contains the playback status: stopped=0, playing=1, paused=2.
                    q_deviceState.playStatus = response.payload & 0xFF
                    //q_deviceState.isPlaying = (response.payload & 0xFF) == 1
                    //handleResponseStatus(response)
                    break

                case YX5300.ResponseType.QUERY_VOLUME:
                    q_deviceState.QUERY_VOLUME = response.payload
                    break

                case YX5300.ResponseType.QUERY_TOTAL_TRACK_COUNT:
                    q_deviceState.QUERY_TOTAL_TRACK_COUNT = response.payload
                    break
                case YX5300.ResponseType.QUERY_TRACK:
                    q_deviceState.QUERY_TRACK = response.payload
                    break
                case YX5300.ResponseType.QUERY_FOLDER_TRACK_COUNT:
                    q_deviceState.QUERY_FOLDER_TRACK_COUNT = response.payload
                    break

                case YX5300.ResponseType.QUERY_FOLDER_COUNT:
                    q_deviceState.QUERY_FOLDER_COUNT = response.payload
                    break

                default:
                    break
            }
        }
    }
 */
    /* 
        function handleResponseTrackNotFound() { // kommt aus Endlosschleife inBackground readSerialresponse: YX5300.Response
            //if (!q_deviceState)
            //    return
    
            q_playStatus = 0 // 0 Stopped, 1 Playing, 2 Paused
    
            if (mp3.track < q_maxTracksInFolder)
                q_maxTracksInFolder = mp3.track
    
            if (q_repeatMode === eMp3Repeat.wiederholen) {
                mp3.track = 1
                playTrackOnDevice()
            }
    
            //if (q_deviceState.track > 1 && q_deviceState.playMode === ePlayMode.Folder && q_deviceState.repeat === eMp3Repeat.wiederholen) {
            //    q_deviceState.track = 1
            //    playTrackOnDevice() //q_deviceState
            //}
        } */

    /*   function handleResponseTrackCompleted(payload: number) { // kommt aus Endlosschleife inBackground readSerial response: YX5300.Response
          //if (!q_deviceState)
          //    return
  
          // At end of playback we receive up to two TRACK_COMPLETED events.
          // We use the 1st TRACK_COMPLETED event to notify playback as complete
          // or to advance folder play. A following 2nd event with same playload is ignored.
          if (q_previousTrackCompletedResponse !== payload) { //response.
  
              if (mp3.onTrackCompletedEventHandler) {
                  mp3.onTrackCompletedEventHandler(mp3.folder, mp3.track)
              }
  
              //control.raiseEvent(MICROBIT_MAKERBIT_MP3_TRACK_COMPLETED_ID, q_deviceState.track)
  
              //q_deviceState.lastTrackEventValue = q_deviceState.track
              q_playStatus = 0 // 0 Stopped, 1 Playing, 2 Paused
  
              if (q_repeatMode === eMp3Repeat.folder) {
                  mp3.track++                           // hier wird der folgende Titel gestartet
                  playTrackOnDevice()
              } else if (q_playlist2 && q_repeatMode === eMp3Repeat.playlist && q_playlist2.length > ++q_playlist_index) {
                  //q_playlist_index++
                  //q_deviceState.folder = q_playlist[q_playlist_index][0]  //  0 Ordner
                  //q_deviceState.track = q_playlist[q_playlist_index][1]   // 1 Track
                  mp3.folder = Math.idiv(q_playlist2[q_playlist_index], 1000)   // 0 xx___ Ordner bis 99
                  mp3.track = q_playlist2[q_playlist_index] % 1000              // 1 __xxx Track bis 255
                  playTrackOnDevice()
              }
  
              //if (q_deviceState.playMode === ePlayMode.Folder) {
              //    q_deviceState.track++                           // hier wird der folgende Titel gestartet
              //    playTrackOnDevice() // q_deviceState
              //}
  
              q_previousTrackCompletedResponse = payload//response.
          }
      } */


    /*   function playTrackOnDevice(): void { //targetState: iDeviceState
          q_previousTrackCompletedResponse = -1
  
          //sendCommand(YX5300.playTrackFromFolder(targetState.track, targetState.folder))
  
          //if (targetState.playMode === ePlayMode.Track && targetState.repeat === eMp3Repeat.dauerhaft)
          //    sendCommand(YX5300.enableRepeatModeForCurrentTrack())
  
          if (mp3.folder > 0 && mp3.folder <= 99 && mp3.track > 0 && mp3.track <= 255) {
  
              sendCommand(YX5300.playTrackFromFolder(mp3.track, mp3.folder))
  
              if (q_repeatMode === eMp3Repeat.wiederholen)
                  sendCommand(YX5300.enableRepeatModeForCurrentTrack())
  
              //if (q_deviceState.playMode === ePlayMode.Track && q_deviceState.repeat === eMp3Repeat.wiederholen)
              //    sendCommand(YX5300.enableRepeatModeForCurrentTrack())
  
              if (mp3.onTrackStartedEventHandler) {
                  mp3.onTrackStartedEventHandler(mp3.folder, mp3.track)
              }
  
              //control.raiseEvent(MICROBIT_MAKERBIT_MP3_TRACK_STARTED_ID, q_track)
              q_playStatus = 1 // 0 Stopped, 1 Playing, 2 Paused
              //q_deviceState.lastTrackEventValue = q_deviceState.track
          }
      } */







    // ==========  YX5300 asynchronous serial port control commands

    export namespace YX5300 {
        //export interface Response {
        //    type: ResponseType
        //    payload?: number
        //}

        export const REQUIRED_PAUSE_BETWEEN_COMMANDS_MILLIS = 300
        export const MAX_TRACKS_PER_FOLDER = 255

        const enum CommandCode {
            //PLAY_NEXT_TRACK = 0x01, // 0x01 bis 0x19: Reine Steuerbefehle (Play, Pause, Lautstärke, Ordner wählen usw.).
            //PLAY_PREV_TRACK = 0x02,
            PLAY_TRACK = 0x03,
            INCREASE_VOLUME = 0x04,
            DECREASE_VOLUME = 0x05,
            SET_VOLUME = 0x06,
            REPEAT_TRACK = 0x08,
            SELECT_DEVICE = 0x09,
            RESET = 0x0c,
            RESUME = 0x0d,
            PAUSE = 0x0e,
            PLAY_TRACK_FROM_FOLDER = 0x0f,
            STOP = 0x16,
            REPEAT_FOLDER = 0x17,
            PLAY_RANDOM = 0x18,
            REPEAT_CURRENT_TRACK = 0x19,
            MUTE = 0x1a,

            // QUERY bedeutet - es kommt eine Response • 0x41 bis 0x4F: Reine Abfragen (Queries wie 0x48, 0x4C, 0x4E).
            QUERY_STATUS = 0x42,
            QUERY_VOLUME = 0x43,
            QUERY_TOTAL_TRACK_COUNT = 0x48, // liefert die Gesamtanzahl aller abspielbaren Audiodateien (MP3/WAV) auf der gesamten SD-Karte zurück.
            QUERY_TRACK = 0x4c,             // aktuellen Titel abfragen, globaler FAT-Dateiindex auf der gesamten SD Karte, nicht im Ordner
            QUERY_FOLDER_TRACK_COUNT = 0x4e,// Anzahl der Titel in dem als Parameter übergebenen Ordner
            QUERY_FOLDER_COUNT = 0x4f       // alle FAT Ordner, Unterordner auch versteckte
        }

        export const enum ResponseType {
            RESPONSE_INVALID = 0x00,
            RESPONSE_START_BYTE = 0x7e,
            RESPONSE_VER_BYTE = 0xff,
            RESPONSE_ENDING_BYTE = 0xef,
            //TF_CARD_INSERT = 0x3a,
            //TF_CARD_REMOVE = 0x3b,          // eingefügt
            TRACK_COMPLETED = 0x3d,
            INIT = 0x3f,                    // eingefügt
            TRACK_NOT_FOUND = 0x40,
            //ACK = 0x41,

            // QUERY bedeutet - es kommt eine Response mit dem CommandCode
            QUERY_STATUS = 0x42,
            QUERY_VOLUME = 0x43,
            QUERY_TOTAL_TRACK_COUNT = 0x48, // eingefügt
            QUERY_TRACK = 0x4c,
            QUERY_FOLDER_TRACK_COUNT = 0x4e,
            QUERY_FOLDER_COUNT = 0x4f,
        }
        /*
1. Aktive Abfrage per 0x48 (QUERY_TOTAL_TRACK_COUNT) oder 0x3F (QUERY_ONLINE_DEVICES):
    • Über 0x48: Sende 0x48 (Gesamtanzahl der Tracks). Kommt eine Zahl > 0 zurück, steckt eine lesbare SD-Karte mit MP3s drin. Kommt 0 zurück oder antwortet der Chip mit dem Fehlercode 0x40 (ERROR) (Parameter 0x01 = Modul beschäftigt / keine Karte bzw. 0x03 / 0x04 = SD-Karte nicht gefunden / Lesefehler), fehlt die Karte.
    • Über 0x3F (Initialisierung / Online-Geräte abfragen): Sendest du 7E FF 06 3F 00 00 00 FE BC EF, antwortet der Chip ebenfalls mit 0x3F. Steht in Byte 6 (DAT2) der Wert 0x02 (Bit 1 gesetzt), ist die TF-/SD-Karte online und bereit. Steht dort 0x00, ist keine Karte eingelegt.
2. Live-Überwachung im Betrieb (0x3A und 0x3B kombinieren):
    • Wenn du den Status dauerhaft in einer Variable sdKarteVorhanden: boolean aktuell halten willst, kombinierst du am besten beides:
        • Beim Start einmalig mit 0x3F (oder 0x48) prüfen, ob die Karte schon drin steckt.
        • In deinem handleResponse() zusätzlich auf 0x3A (TF_CARD_INSERT) -> true und 0x3B (TF_CARD_REMOVE) -> false reagieren, falls jemand die Karte im laufenden Betrieb zieht oder einsteckt.
        */
        let commandBuffer: Buffer = undefined

        function composeSerialCommand(command: CommandCode, dataHigh: number, dataLow: number): Buffer {
            if (!commandBuffer) {
                commandBuffer = Buffer.create(8) // pins.createBuffer(8)
                commandBuffer[0] = 0x7e // commandBuffer.setNumber(NumberFormat.UInt8LE, 0, 0x7e)
                commandBuffer[1] = 0xff // commandBuffer.setNumber(NumberFormat.UInt8LE, 1, 0xff)
                commandBuffer[2] = 0x06 // commandBuffer.setNumber(NumberFormat.UInt8LE, 2, 0x06)
                commandBuffer[4] = 0x00 // commandBuffer.setNumber(NumberFormat.UInt8LE, 4, 0x00)
                commandBuffer[7] = 0xef // commandBuffer.setNumber(NumberFormat.UInt8LE, 7, 0xef)
            }
            commandBuffer[3] = command // commandBuffer.setNumber(NumberFormat.UInt8LE, 3, command)
            commandBuffer[5] = dataHigh // commandBuffer.setNumber(NumberFormat.UInt8LE, 5, dataHigh)
            commandBuffer[6] = dataLow // commandBuffer.setNumber(NumberFormat.UInt8LE, 6, dataLow)
            return commandBuffer
        }

        //export function next(): Buffer {
        //    return composeSerialCommand(CommandCode.PLAY_NEXT_TRACK, 0x00, 0x00)
        //}

        //export function previous(): Buffer {
        //    return composeSerialCommand(CommandCode.PLAY_PREV_TRACK, 0x00, 0x00)
        //}

        export function playTrack(track: number): Buffer {
            return composeSerialCommand(CommandCode.PLAY_TRACK, 0x00, track)
        }

        export function increaseVolume(): Buffer {
            return composeSerialCommand(CommandCode.INCREASE_VOLUME, 0x00, 0x00)
        }

        export function decreaseVolume(): Buffer {
            return composeSerialCommand(CommandCode.DECREASE_VOLUME, 0x00, 0x00)
        }

        export function setVolume(volume: number): Buffer {
            const clippedVolume = Math.min(Math.max(volume, 0), 30)
            return composeSerialCommand(CommandCode.SET_VOLUME, 0x00, clippedVolume)
        }

        export function repeatTrack(track: number): Buffer {
            return composeSerialCommand(CommandCode.REPEAT_TRACK, 0x00, track)
        }

        export function selectDeviceTfCard(): Buffer {
            return composeSerialCommand(CommandCode.SELECT_DEVICE, 0x00, 0x02)
        }

        // RESET
        export function reset(): Buffer {
            return composeSerialCommand(CommandCode.RESET, 0x00, 0x00)
        }



        export function resume(): Buffer {
            return composeSerialCommand(CommandCode.RESUME, 0x00, 0x00)
        }

        export function pause(): Buffer {
            return composeSerialCommand(CommandCode.PAUSE, 0x00, 0x00)
        }

        export function playTrackFromFolder(track: number, folder: number): Buffer {
            return composeSerialCommand(CommandCode.PLAY_TRACK_FROM_FOLDER, folder, track)
        }

        // QUERY bedeutet - es kommt eine Response mit dem CommandCode
        export function queryStatus(): Buffer {
            return composeSerialCommand(CommandCode.QUERY_STATUS, 0x00, 0x00)
        }

        export function queryVolume(): Buffer {
            return composeSerialCommand(CommandCode.QUERY_VOLUME, 0x00, 0x00)
        }

        export function queryTotalTrackCount(): Buffer {
            return composeSerialCommand(CommandCode.QUERY_TOTAL_TRACK_COUNT, 0x00, 0x00) // neu
        }

        export function queryTrack(): Buffer {
            return composeSerialCommand(CommandCode.QUERY_TRACK, 0x00, 0x00)
        }

        export function queryFolderTrackCount(folder: number): Buffer {
            return composeSerialCommand(CommandCode.QUERY_FOLDER_TRACK_COUNT, 0x00, folder)
        }

        export function queryFolderCount(): Buffer {
            return composeSerialCommand(CommandCode.QUERY_FOLDER_COUNT, 0x00, 0x00)
        }
        // QUERY bedeutet - es kommt eine Response mit dem CommandCode


        export function stop(): Buffer {
            return composeSerialCommand(CommandCode.STOP, 0x00, 0x00)
        }

        export function repeatFolder(folder: number): Buffer {
            return composeSerialCommand(CommandCode.REPEAT_FOLDER, folder, 0x02)
        }

        export function playRandom(): Buffer {
            return composeSerialCommand(CommandCode.PLAY_RANDOM, 0x00, 0x00)
        }

        export function enableRepeatModeForCurrentTrack(): Buffer {
            return composeSerialCommand(CommandCode.REPEAT_CURRENT_TRACK, 0x00, 0x00)
        }

        function disableRepeatMode(): Buffer {
            return composeSerialCommand(CommandCode.REPEAT_CURRENT_TRACK, 0x00, 0x01)
        }

        export function mute(): Buffer {
            return composeSerialCommand(CommandCode.MUTE, 0x00, 0x01)
        }

        export function unmute(): Buffer {
            return composeSerialCommand(CommandCode.MUTE, 0x00, 0x00)
        }

        /* export function decodeResponseBuffer(response: Buffer): Response {
            if (response.length != 10)
                return { type: ResponseType.RESPONSE_INVALID }

            if (response[0] != ResponseType.RESPONSE_START_BYTE)
                return { type: ResponseType.RESPONSE_INVALID }

            if (response[1] != ResponseType.RESPONSE_VER_BYTE)
                return { type: ResponseType.RESPONSE_INVALID }

            if (response[9] != ResponseType.RESPONSE_ENDING_BYTE)
                return { type: ResponseType.RESPONSE_INVALID }

            const type = response[3] //.getNumber(NumberFormat.UInt8LE, 3)

            const payload = (response[5] << 8) | response[6]

            return { type: type, payload: payload }
        } */
        /*
Byte-Index	Bedeutung	Wert (Hex)	Erklärung
0	Start-Byte	0x7E	Paketbeginn
1	Version	0xFF	    Protokollversion
2	Länge	0x06	    Anzahl der folgenden Bytes bis zur Checksumme
3	Response-Code 0x4C	Antwort auf QUERY_TRACK (STS_PLAYING)
4	Feedback	0x00	Standardmäßig 0x00
5	Track High-Byte (DAT1)	z. B. 0x00	Oberes Byte der Titelnummer
6	Track Low-Byte (DAT2)	z. B. 0x03	Unteres Byte der Titelnummer (hier: Track 3)
7	Checksum High	0xFE	Prüfsumme High-Byte
8	Checksum Low	0xAC	Prüfsumme Low-Byte
9	End-Byte	0xEF	Paketende
        */
    }

} // serialmp3.ts
