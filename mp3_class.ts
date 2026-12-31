
namespace serial // mp3_class.ts
    /*

    */ {
    // 2. Die Klasse selbst (kostet 0 Bytes in der .hex, solange new mp3_class() nirgends aufgerufen wird!)
    export class mp3_class {
        // Programm Status (nicht vom mp3 Modul)
        private folder: number = 1   // Ordner
        private track: number = 1    // Titel
        private volume: number = 20  // Lautstärke
        private play_status = 0      // 0 Stopped, 1 Playing, 2 Paused
        private repeat_mode: mp3.e_repeat = mp3.e_repeat.einmal // bei playMp3TrackFromFolder-Block gespeichert; einmal=0, wiederholen=1, folder=2, playlist=4

        private readonly REQUIRED_PAUSE_BETWEEN_COMMANDS_MILLIS = 300
        private readonly MAX_TRACKS_PER_FOLDER = 255
        private readonly MAX_VOLUME = 30

        private max_tracks_in_folder: number = 255 // max bei PLAY_NEXT_TRACK; bei TrackNotFound auf q_track gesetzt und bei playMp3TrackFromFolder auf 255
        private previous_track_completed_response: number = -1 // verhindert doppelte TrackCompleted Response vom MP3 Modul


        // Array für letzte 8 Response Code und Daten vom mp3 Modul
        private response_codes: mp3.e_response[] = []
        private response_values: number[] = []

        // Playlist
        private readonly playlist: number[] // readonly immer 8 Elemente
        //public readonly playlist_length: number
        private play_index: number = 0 // aktueller Titel in der Playlist
        private edit_index: number = 0 // aktuelle Eingabezeile in der Playlist (KeyPad)
        private edit_string: string = ""
        private readonly displaylist: string[]

        private readonly commandBuffer: Buffer = null

        constructor(rx: SerialPin, tx: SerialPin) {
            serial.redirect(rx, tx, BaudRate.BaudRate9600)
            //serial.setTxBufferSize(32)
            //serial.setRxBufferSize(32)
            basic.pause(100)

            this.playlist = [0, 0, 0, 0, 0, 0, 0, 0] // readonly immer 8 Elemente
            this.displaylist = ["", "", "", "", "", "", "", ""]

            this.commandBuffer = Buffer.create(8)
            this.commandBuffer[0] = 0x7e
            this.commandBuffer[1] = 0xff
            this.commandBuffer[2] = 0x06
            this.commandBuffer[4] = 0x00
            this.commandBuffer[7] = 0xef

            control.inBackground(() => this.serial_read_background())

            // im constructor keine Blöcke mit mp3. aufrufen!
        }


        // ========== Programm Status (nicht vom mp3 Modul)

        public status(e: mp3.e_status): number {
            switch (e) {
                case mp3.e_status.folder: return this.folder
                case mp3.e_status.track: return this.track
                case mp3.e_status.volume: return this.volume
                case mp3.e_status.play_status: return this.play_status
                case mp3.e_status.repeat_mode: return this.repeat_mode
                default: return 0
            }
        }

        // ========== serial.readBuffer // control.inBackground

        private serial_read_background() {
            while (true) {
                // 1. Blockierend auf genau 1 Byte warten (verhindert auch gleich den CPU-Absturz!)
                const start_buffer = serial.readBuffer(1)

                // 2. Prüfen, ob es das Start-Byte 0x7E (126) vom YX5300 ist
                if (start_buffer.length > 0 && start_buffer[0] == 0x7E) {
                    // 3. Die restlichen 9 Bytes des Pakets abholen
                    const rest_buffer = serial.readBuffer(9)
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
                    // 4. Prüfen, ob das End-Byte (Index 8 im Rest = 10. Byte) 0xEF (239) ist
                    if (rest_buffer.length == 9 && rest_buffer[8] == 0xEF && rest_buffer[0] == 0xFF && rest_buffer[1] == 0x06) {
                        const response: mp3.e_response = rest_buffer[2]
                        const value = rest_buffer.getNumber(NumberFormat.UInt16BE, 4)

                        // Hier das gültige Paket verarbeiten oder in deine Queue (Array) pushen!

                        if (response === mp3.e_response.TrackFinished) {
                            // At end of playback we receive up to two TRACK_COMPLETED events.
                            // We use the 1st TRACK_COMPLETED event to notify playback as complete
                            // or to advance folder play. A following 2nd event with same playload is ignored
                            if (this.previous_track_completed_response !== value) {
                                this.play_status = 0 // 0 Stopped, 1 Playing, 2 Pause
                                this.store_response(response, this.folder * 1000 + this.track)
                                if (this.repeat_mode === mp3.e_repeat.folder) {
                                    this.track++            // hier wird der Titel track+1 gestartet
                                    this.play_track()
                                }
                                else if (this.playlist && this.repeat_mode === mp3.e_repeat.playlist && this.playlist.length > ++this.play_index) {
                                    while (this.play_index < this.playlist.length && this.playlist[this.play_index] < 1001) {
                                        this.play_index++   // leere / ungültige Einträge <1001 überspringen
                                    }
                                    if (this.play_index < this.playlist.length) {
                                        this.folder = Math.idiv(this.playlist[this.play_index], 1000)   // 0 xx___ Ordner bis 99
                                        this.track = this.playlist[this.play_index] % 1000              // 1 __xxx Track bis 255
                                        this.play_track()   // hier wird der nächste Titel in der Playlist gestartet
                                    }
                                    else
                                        this.play_index = this.playlist.length - 1  // ans Ende setzen
                                }
                                this.previous_track_completed_response = value
                            }
                        }
                        else if (response === mp3.e_response.TRACK_NOT_FOUND) {
                            this.play_status = 0 // 0 Stopped, 1 Playing, 2 Paused
                            this.store_response(response, this.folder * 1000 + this.track)
                            if (this.max_tracks_in_folder > this.track) // this.track NOT_FOUND
                                this.max_tracks_in_folder = this.track
                            if (this.repeat_mode === mp3.e_repeat.wiederholen) { // am Ende wiederholen ab 1. Titel
                                this.track = 1
                                this.play_track()
                            }
                        }
                        else {
                            // alle anderen mp3.e_response: unaufgefordert und Antworten auf Abfragen (Query)
                            this.store_response(response, value)
                        }
                    }
                }
                basic.pause(100)
            } // while (true)
        }


        // ========== serial.writeBuffer

        private serial_write(command: mp3e.e_command, data_high: number, data_low: number): void {
            this.commandBuffer[3] = command
            this.commandBuffer[5] = data_high
            this.commandBuffer[6] = data_low

            serial.writeBuffer(this.commandBuffer)
            basic.pause(this.REQUIRED_PAUSE_BETWEEN_COMMANDS_MILLIS)
        }

        // ========== Kommandos ohne Parameter

        public run_command(command: mp3.e_run_command): void { // sendet seriell an mp3 Modul
            switch (command) {
                case mp3.e_run_command.PLAY_NEXT_TRACK:
                    if (this.track < this.max_tracks_in_folder) {
                        this.track++ // += 1
                        if (this.repeat_mode !== mp3.e_repeat.folder) {
                            this.repeat_mode = mp3.e_repeat.folder // damit erscheint der Titel in der Playlist
                            this.playlist_clear(1) // ab 2. Eintrag, aktueller bleibt stehen
                        }
                        this.play_track()
                    }
                    break
                case mp3.e_run_command.PLAY_PREVIOUS_TRACK:
                    if (this.track > 1)
                        this.track-- // -= 1
                    if (this.repeat_mode !== mp3.e_repeat.folder) {
                        this.repeat_mode = mp3.e_repeat.folder // damit erscheint der Titel in der Playlist
                        this.playlist_clear(1)
                    }
                    this.play_track()
                    break
                case mp3.e_run_command.INCREASE_VOLUME:
                    if (this.volume < this.MAX_VOLUME)
                        this.serial_write(mp3e.e_command.SET_VOLUME, 0, ++this.volume)
                    break
                case mp3.e_run_command.DECREASE_VOLUME:
                    if (this.volume > 0)
                        this.serial_write(mp3e.e_command.SET_VOLUME, 0, --this.volume)
                    break
                case mp3.e_run_command.PAUSE:
                    this.play_status = 2
                    this.serial_write(mp3e.e_command.PAUSE, 0, 0)
                    break
                case mp3.e_run_command.RESUME:
                    this.play_status = 1
                    this.serial_write(mp3e.e_command.RESUME, 0, 0)
                    break
                case mp3.e_run_command.STOP:
                    this.play_status = 0 // 0 Stopped, 1 Playing, 2 Paused
                    this.serial_write(mp3e.e_command.STOP, 0, 0)
                    break
                case mp3.e_run_command.MUTE:
                    this.serial_write(mp3e.e_command.MUTE, 0, 1)
                    break
                case mp3.e_run_command.UNMUTE:
                    this.serial_write(mp3e.e_command.MUTE, 0, 0)
                    break
                case mp3.e_run_command.RANDOM:
                    this.serial_write(mp3e.e_command.PLAY_RANDOM, 0, 0)
                    break
                case mp3.e_run_command.RESET:
                    this.serial_write(mp3e.e_command.RESET, 0, 0)
                    basic.pause(800)
                    this.serial_write(mp3e.e_command.SELECT_DEVICE, 0, 2)
                    basic.pause(200)
                    break
            } // switch
        }

        // ========== Kommandos mit Parameter

        public set_volume(volume: number): void {
            this.volume = Math.min(Math.max(volume, 0), this.MAX_VOLUME)
            this.serial_write(mp3e.e_command.SET_VOLUME, 0, this.volume)
        }

        // inBackground und Block
        public play_track(): void {
            this.previous_track_completed_response = -1
            if (this.folder > 0 && this.folder <= 99 && this.track > 0 && this.track <= 255) {

                //this.send_command(mp3.YX5300.playTrackFromFolder(this.track, this.folder)) // Start 1 Titel abspielen
                this.serial_write(mp3e.e_command.PLAY_TRACK_FROM_FOLDER, this.folder, this.track) // Reihenfolge: folder, track
                if (this.repeat_mode === mp3.e_repeat.wiederholen)
                    //this.send_command(mp3.YX5300.enableRepeatModeForCurrentTrack()) // RepeatMode aktivieren (den selben Titel wiederholen)
                    this.serial_write(mp3e.e_command.REPEAT_CURRENT_TRACK, 0, 0)
                else if (this.repeat_mode === mp3.e_repeat.folder)
                    this.playlist_append(this.folder * 1000 + this.track)

                this.play_status = 1 // 0 Stopped, 1 Playing, 2 Paused
                this.store_response(mp3.e_response.PLAY_TRACK, this.folder * 1000 + this.track)
            }
        }

        // vom Block, wertet Parameter aus
        public play(ordner: number, titel: number, repeat = mp3.e_repeat.einmal): void {
            if (repeat === mp3.e_repeat.playlist) {
                if (this.playlist_empty())   // nur wenn leer, die Parameter rein schreiben
                    mp3.playlist_set(0, ordner, titel) //mp3.playlist[0] = ordner * 1000 + titel
                // sonst werden die Parameter ordner, titel ignoriert
                this.folder = this.playlist_ordner(this.play_index)  // 0 xx___ Ordner bis 99
                this.track = this.playlist_titel(this.play_index)    // 1 __xxx Track bis 255
            } else {
                this.folder = ordner
                this.track = titel
                if (repeat === mp3.e_repeat.folder)
                    mp3.playlist_clear(0) // gespielte Titel werden angehängt (in mp3.play_track())
                else // e_repeat.einmal e_repeat.wiederholen
                    mp3.playlist_set(0, ordner, titel) // den einen Titel an [0] eintragen
            }
            this.play_index = 0                                          // Playlist von vorn beginnen
            this.repeat_mode = repeat // Parameter
            this.max_tracks_in_folder = this.MAX_TRACKS_PER_FOLDER

            this.play_track() // nur bei e_repeat.folder werden alle Titel angehängt

        }


        // ========== Response speichern und lesen

        // 1. Im Hintergrund-Thread (serial.read): Code & Daten ablegen
        private store_response(cmd: mp3.e_response, value: number): void {
            const idx = this.response_codes.indexOf(cmd)
            if (idx >= 0) {
                // Vorhandenen Code mit dem neuesten Wert überschreiben
                this.response_values[idx] = value
            } else {
                // Auf max. 8 Einträge begrenzen: ältesten Eintrag [0] entfernen
                if (this.response_codes.length >= 8) {
                    this.response_codes.shift()
                    this.response_values.shift()
                }
                this.response_values.push(value)
                this.response_codes.push(cmd)
            }
        }

        // 2. Im Haupt-Thread (bei Bedarf abholen & löschen):
        // Gibt den 16-Bit-Datenwert zurück, oder -1 wenn nichts vorliegt
        public pop_response(response_code: mp3.e_response): number {
            const response_index = this.response_codes.indexOf(response_code)
            if (response_index >= 0) {
                this.response_codes.removeAt(response_index)            // 1. Code entfernen
                return this.response_values.removeAt(response_index)    // 2. Value entfernen und zurück geben
            }
            else if (response_code === mp3.e_response.RESPONSE && this.response_codes.length > 0)
                // hier werden 3 Byte (Code << 16 | Value) zurück gegeben und gelöscht -> zur Anzeige als HEX
                return this.response_codes.removeAt(0) << 16 | this.response_values.removeAt(0) // beide (0) entfernen
            else
                return -1
        }

        public has_response(response_code: mp3.e_response): boolean {
            if (response_code === mp3.e_response.RESPONSE) // testen, ob irgend ein Eintrag in der Liste response_codes ist
                return this.response_codes.length > 0 // ist true, bis die ganze Liste mit pop_response geleert wurde
            else
                return this.response_codes.indexOf(response_code) >= 0 // bei normaler Response testen, ob dieser Eintrag vorhanden ist
        }



        // ========== Playlist

        public playlist_clear(start_index: number) { // ohne Parameter ab nächsten Eintrag löschen (für nächsten/vorh Titel)
            for (let i = Math.constrain(start_index, 0, this.playlist.length - 1); i < this.playlist.length; i++)
                this.playlist[i] = 0
        }

        public playlist_empty(): boolean {
            for (let i = 0; i < this.playlist.length; i++)
                if (this.playlist[i])
                    return false
            return true
        }

        public playlist_ordner(index: number) {
            return Math.idiv(this.playlist[index], 1000)
        }

        public playlist_titel(index: number) {
            return this.playlist[index] % 1000
        }

        public playlist_set(index: number, ordner: number, titel: number) {
            if (index >= 0 && index < this.playlist.length
                && ordner >= 0 && ordner <= 99
                && titel >= 0 && titel <= 255) {

                if (ordner == 0 || titel == 0)
                    this.playlist[index] = 0
                else
                    this.playlist[index] = ordner * 1000 + titel
                return true
            } else
                return false
        }

        private playlist_append(value: number): void { // schreibt in die erste freie Stelle
            for (let i = 0; i < this.playlist.length; i++)
                if (!this.playlist[i]) {
                    this.play_index = i
                    this.playlist[i] = value // freie Stelle gefunden, vorher beenden
                    return
                }
            for (let i = 0; i < this.playlist.length - 1; i++) // Einträge 1-7 nach 0-6 verschieben
                this.playlist[i] = this.playlist[i + 1]
            this.play_index = this.playlist.length - 1 // in [7] neuen Wert eintragen
            this.playlist[this.play_index] = value
        }

        private playlist_edit_next(von: number, bis: number) {
            if (mp3.ondisplay_eventhandler)
                mp3.ondisplay_eventhandler(this.edit_index, von, bis, "--") // aktuelle Zeile auf dem Display löschen
            if (++this.edit_index >= this.playlist.length) // nächste Zeile oder Anfang
                this.edit_index = 0
        }

        public playlist_edit(zeichencode: number, von = 8, bis = 15) {
            // *=42 #=35 0=48 9=57
            if (zeichencode == 42) {
                if (this.edit_string == "*") {  // wenn "*" auf nächste Zeile springen
                    this.playlist_edit_next(von, bis)
                } else {
                    this.edit_string = "*"      // sonst löschen und auf "*" setzen
                }
            } else if (zeichencode == 35) {     // "#"
                if (this.edit_string == "*") {  // bei "*#" Eingabe löschen ""
                    this.edit_string = ""
                } else if (advanced.between(this.edit_string.length, 5, 6)) {   // * und 4..5 Ziffern
                    if (this.playlist_set(this.edit_index,
                        parseInt(this.edit_string.substr(1, this.edit_string.length - 4)),  // in Playlist eintragen
                        parseInt(this.edit_string.substr(-3, 3)))) {

                        this.edit_string = "*"          // nur bei true auf nächste Zeile springen "*"
                        this.playlist_edit_next(von, bis)
                    }
                } else if (this.edit_string == "*0") {  // "*0#" aktuelle Zeile in Playlist löschen
                    this.playlist[this.edit_index] = 0
                    this.edit_string = "*"
                }
            } else if (advanced.between(zeichencode, 48, 57)) { // Ziffern 0..9
                if (advanced.between(this.edit_string.length, 1, 5) && this.edit_string.charAt(0) == "*") { // * und 0..4 Ziffern
                    this.edit_string += String.fromCharCode(zeichencode)                                    // Ziffer als char anhängen
                } else if (this.edit_string.length >= 6 && this.edit_string.charAt(0) == "*") {             // * und 5 Ziffern
                    this.edit_string = "*" + this.edit_string.substr(2, 4) + String.fromCharCode(zeichencode) // links schieben und Ziffer anhängen
                }
            }
            if (mp3.ondisplay_eventhandler)
                mp3.ondisplay_eventhandler(this.edit_index, von, bis, this.edit_string)
            return this.edit_string
        }

        public playlist_display(von: number, bis: number) {
            if (mp3.ondisplay_eventhandler) {
                for (let zeile = 0; zeile < this.playlist.length; zeile++) {
                    const zahl = this.playlist[zeile].toString()
                    const text = ((zeile === this.play_index) ? "*" : " ")  // 1 Zeichen
                        + zeile.toString()                                  // 1 Zeichen 0..7
                        + ((zeile === this.edit_index) ? "*" : " ")         // 1 Zeichen
                        + "     ".substr(0, 5 - zahl.length) + zahl         // 5 Zeichen = 8 Zeichen

                    if (this.displaylist[zeile] !== text) {
                        this.displaylist[zeile] = text
                        mp3.ondisplay_eventhandler(zeile, von, bis, text)
                    }
                }
            }
        }

    } // export class mp3_class

    namespace mp3e { // nur in class mp3_class benutzt, deshalb nicht export

        export const enum e_command {
            // 0x01 bis 0x19: Reine Steuerbefehle (Play, Pause, Lautstärke, Ordner wählen usw.).
            //PLAY_NEXT_TRACK = 0x01,   // CommandCode.PLAY_TRACK, 0x00, track
            //PLAY_PREV_TRACK = 0x02,   // CommandCode.PLAY_PREV_TRACK, 0x00, 0x00
            PLAY_TRACK = 0x03,	        // CommandCode.PLAY_TRACK, 0x00, track
            INCREASE_VOLUME = 0x04,	    // CommandCode.INCREASE_VOLUME, 0x00, 0x00
            DECREASE_VOLUME = 0x05,	    // CommandCode.DECREASE_VOLUME, 0x00, 0x00
            SET_VOLUME = 0x06,	        // CommandCode.SET_VOLUME, 0x00, clippedVolume
            REPEAT_TRACK = 0x08,	    // CommandCode.REPEAT_TRACK, 0x00, track
            SELECT_DEVICE = 0x09,	    // CommandCode.SELECT_DEVICE, 0x00, 0x02
            RESET = 0x0c,	            // CommandCode.RESET, 0x00, 0x00
            RESUME = 0x0d,	            // CommandCode.RESUME, 0x00, 0x00
            PAUSE = 0x0e,	            // CommandCode.PAUSE, 0x00, 0x00
            PLAY_TRACK_FROM_FOLDER = 0x0f,  // CommandCode.PLAY_TRACK_FROM_FOLDER, folder, track
            STOP = 0x16,	            // CommandCode.STOP, 0x00, 0x00
            REPEAT_FOLDER = 0x17,	    // CommandCode.REPEAT_FOLDER, folder, 0x02
            PLAY_RANDOM = 0x18,	        // CommandCode.PLAY_RANDOM, 0x00, 0x00
            REPEAT_CURRENT_TRACK = 0x19,// CommandCode.REPEAT_CURRENT_TRACK, 0x00, 0x00 enableRepeatModeForCurrentTrack
            //                             CommandCode.REPEAT_CURRENT_TRACK, 0x00, 0x01 disableRepeatMode
            MUTE = 0x1a,	            // CommandCode.MUTE, 0x00, 0x01 mute
            //                             CommandCode.MUTE, 0x00, 0x00 unmute

            // QUERY bedeutet - es kommt eine Response • 0x41 bis 0x4F: Reine Abfragen (Queries wie 0x48, 0x4C, 0x4E).
            QUERY_STATUS = 0x42,            // CommandCode.QUERY_STATUS, 0x00, 0x00
            QUERY_VOLUME = 0x43,            // CommandCode.QUERY_VOLUME, 0x00, 0x00
            QUERY_TOTAL_TRACK_COUNT = 0x48, // CommandCode.QUERY_TOTAL_TRACK_COUNT, 0x00, 0x00 
            // liefert die Gesamtanzahl aller abspielbaren Audiodateien (MP3/WAV) auf der gesamten SD-Karte zurück.
            QUERY_TRACK = 0x4c,             // CommandCode.QUERY_TRACK, 0x00, 0x00 
            // aktuellen Titel abfragen, globaler FAT-Dateiindex auf der gesamten SD Karte, nicht im Ordner
            QUERY_FOLDER_TRACK_COUNT = 0x4e,// CommandCode.QUERY_FOLDER_TRACK_COUNT, 0x00, folder 
            // Anzahl der Titel in dem als Parameter übergebenen Ordner
            QUERY_FOLDER_COUNT = 0x4f       // CommandCode.QUERY_FOLDER_COUNT, 0x00, 0x00 
            // Anzahl alle FAT Ordner, Unterordner auch versteckte und ohne Audiodateien
        }

    } // namespace mp3e

} // namespace serial // mp3_class.ts
