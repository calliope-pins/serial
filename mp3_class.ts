// Gib deinen Code hier ein
namespace serial { // mp3_class.ts
    /*

    */

    // 2. Die Klasse selbst (kostet 0 Bytes in der .hex, solange create() nirgends aufgerufen wird!)
    export class mp3_class {
        public folder: number = 1  // Ordner
        public track: number = 1   // Titel
        public volume: number = 20 // Lautstärke

        public readonly playlist: number[] // readonly immer 8 Elemente
        public play_index: number = 0 // aktueller Titel in der Playlist
        public edit_index: number = 0 // aktuelle Eingabezeile in der Playlist (KeyPad)

        public repeat_mode: e_mp3_repeat = e_mp3_repeat.einmal // bei playMp3TrackFromFolder-Block gespeichert; einmal=0, wiederholen=1, folder=2, playlist=4
        public last_response_type: YX5300.ResponseType = 0 // != 0 -> Anzeige aktualisieren, wird danach auf 0 gesetzt
        public max_tracks_in_folder: number = YX5300.MAX_TRACKS_PER_FOLDER // max bei PLAY_NEXT_TRACK; bei TrackNotFound auf q_track gesetzt und bei playMp3TrackFromFolder auf 255
        private previous_track_completed_response: number = -1 // verhindert doppelte TrackCompleted Responsen vom MP3 Modul

        public play_status = 0 // 0 Stopped, 1 Playing, 2 Paused; Ergebnis von QUERY_STATUS; nur für mp3Status-Block
        public sdcard_ready = 0 // 0 nicht bereit 2 SD bereit (1 wäre USB Stick); Ergebnis von INIT; nur für mp3Status-Block

        // QUERY bedeutet - es kommt eine Response mit dem CommandCode
        private query_VOLUME = 0 //
        private query_TOTAL_TRACK_COUNT = 0
        private query_TRACK = 0
        private query_FOLDER_TRACK_COUNT = 0
        private query_FOLDER_COUNT = 0


        public onTrackStartedEventHandler: (ordner: number, titel: number) => void
        public onTrackCompletedEventHandler: (ordner: number, titel: number) => void
        public onDisplayEventHandler: (zeile: number, von: number, bis: number, text: string) => void


        constructor(rx: SerialPin, tx: SerialPin) {
            serial.redirect(tx, rx, BaudRate.BaudRate9600)
            serial.setRxBufferSize(32)
            basic.pause(100)

            this.playlist = [0, 0, 0, 0, 0, 0, 0, 0] // readonly immer 8 Elemente

            //control.inBackground(() => this.read_serial_background())

            // im constructor keine Blöcke mit mp3. aufrufen!
            //mp3_run_command(e_mp3_command.RESET)    // Block
            //  this.send_command(YX5300.unmute())
            // mp3_set_volume(30)                    // Block
        }

        private read_serial_background() {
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
                    if (rest_buffer.length == 9 && rest_buffer[8] == 0xEF) {
                        // Hier das gültige Paket verarbeiten oder in deine Queue (Array) pushen!
                        this.handle_response(
                            rest_buffer[2], // Response-Code; Das eigentliche Command-Byte (z. B. 0x3D = Track beendet)
                            rest_buffer[4], // High-Byte
                            rest_buffer[5]  // Low-Byte
                        )
                    }
                }
                basic.pause(100)
            } // while (true)
        }

        // aufgerufen von read_serial_background
        private handle_response(response_type: YX5300.ResponseType, daten_high: number, daten_low: number) {
            const payload = (daten_high << 8) | daten_low

            switch (response_type) {
                case YX5300.ResponseType.TRACK_NOT_FOUND:
                    this.play_status = 0 // 0 Stopped, 1 Playing, 2 Paused
                    if (this.max_tracks_in_folder > this.track) // this.track NOT_FOUND
                        this.max_tracks_in_folder = this.track
                    if (this.repeat_mode === e_mp3_repeat.wiederholen) { // am Ende wiederholen ab 1. Titel
                        this.track = 1
                        this.play_track()
                    }
                    break
                case YX5300.ResponseType.TRACK_COMPLETED:
                    //handleResponseTrackCompleted(payload) 
                    // At end of playback we receive up to two TRACK_COMPLETED events.
                    // We use the 1st TRACK_COMPLETED event to notify playback as complete
                    // or to advance folder play. A following 2nd event with same playload is ignored
                    if (this.previous_track_completed_response !== payload) {
                        if (this.onTrackCompletedEventHandler)
                            this.onTrackCompletedEventHandler(this.folder, this.track) // Event auslösen wenn abonniert
                        this.play_status = 0 // 0 Stopped, 1 Playing, 2 P
                        if (this.repeat_mode === e_mp3_repeat.folder) {
                            this.track++                            // hier wird der Titel track+1 gestartet
                            this.play_track()
                        } else if (this.playlist && this.repeat_mode === e_mp3_repeat.playlist && this.playlist.length > ++this.play_index) {
                            this.folder = Math.idiv(this.playlist[this.play_index], 1000)   // 0 xx___ Ordner bis 99
                            this.track = this.playlist[this.play_index] % 1000              // 1 __xxx Track bis 255
                            this.play_track()                       // hier wird der nächste Titel in der Playlist gestartet
                        }
                        this.previous_track_completed_response = payload
                    }
                    break
                case YX5300.ResponseType.INIT:
                    this.sdcard_ready = daten_low
                    break

                // QUERY bedeutet - es kommt eine Response mit dem CommandCode
                case YX5300.ResponseType.QUERY_STATUS:
                    // The data high bytes contains the file store (TF/SD Karte is 2). 0 kein Medium, 1 USB-Stick, 2 SD/TF Karte, 0x10 Sleep-Modus
                    // The data low byte contains the playback status: stopped=0, playing=1, paused=2.
                    this.play_status = daten_low // 0 Stopped, 1 Playing, 2 Paused // response.payload & 0xFF
                    break
                case YX5300.ResponseType.QUERY_VOLUME:
                    this.query_VOLUME = daten_low
                    break
                case YX5300.ResponseType.QUERY_TOTAL_TRACK_COUNT:
                    this.query_TOTAL_TRACK_COUNT = payload
                    break
                case YX5300.ResponseType.QUERY_TRACK:
                    this.query_TRACK = payload
                    break
                case YX5300.ResponseType.QUERY_FOLDER_TRACK_COUNT:
                    this.query_FOLDER_TRACK_COUNT = payload
                    break
                case YX5300.ResponseType.QUERY_FOLDER_COUNT:
                    this.query_FOLDER_COUNT = payload
                    break
            } // switch
        }

        public play_track(): void {
            this.previous_track_completed_response = -1
            if (this.folder > 0 && this.folder <= 99 && this.track > 0 && this.track <= 255) {
                this.send_command(YX5300.playTrackFromFolder(this.track, this.folder)) // Start 1 Titel abspielen
                if (this.repeat_mode === e_mp3_repeat.wiederholen)
                    this.send_command(YX5300.enableRepeatModeForCurrentTrack()) // RepeatMode aktivieren (den selben Titel wiederholen)
                if (this.onTrackStartedEventHandler)
                    this.onTrackStartedEventHandler(this.folder, this.track) // Event auslösen wenn abonniert
                this.play_status = 1 // 0 Stopped, 1 Playing, 2 Paused
                //q_deviceState.lastTrackEventValue = q_deviceState.track
            }
        }

        public send_command(command: Buffer): void {
            serial.writeBuffer(command)
            basic.pause(YX5300.REQUIRED_PAUSE_BETWEEN_COMMANDS_MILLIS)
        }


    } // export class mp3_class

} // mp3_class.ts
