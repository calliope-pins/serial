namespace serial { // mp3_playlist.ts
    /*
    */

    // color="#0078D7" icon="\uf001" block="MP3 Player"
    //namespace mp3 {

    // 1. Factory-Funktion: Erzeugt das Objekt (wird beim Start als Block "setze player auf ..." genutzt)
    //% group="Serial MP3 Player YX6300" subcategory="MP3 Playlist" color=#000080
    //% blockId=mp3_create
    //% block="MP3 Player an RX %rx TX %tx" weight=8
    //% blockSetVariable=mp3
    export function create(rx: SerialPin, tx: SerialPin): Mp3Player {
        return new Mp3Player(rx, tx)
    }

    let q_onInfoHandler: (zeile: number, text: string) => void = null

    //% group="Serial MP3 Player YX6300" subcategory="MP3 Playlist" color=#000080
    //% blockId=mp3_on_display_info
    //% block="wenn MP3 Display-Text $zeile $text"
    //% draggableParameters="reporter"
    export function onDisplayInfo(handler: (zeile: number, text: string) => void): void {
        q_onInfoHandler = handler
    }




    // 2. Die Klasse selbst (kostet 0 Bytes in der .hex, solange create() nirgends aufgerufen wird!)
    export class Mp3Player {
        private track: number
        private volume: number

        private readonly playlist: number[]
        private play_index: number
        private edit_index: number


        constructor(rx: SerialPin, tx: SerialPin) {
            this.track = 1
            this.volume = 15
            this.playlist = [0, 0, 0, 0, 0, 0, 0, 0]
            //this.onDisplayEventHandler = null
            //serial.redirect(tx, rx, BaudRate.BaudRate9600)
            //serial.setRxBufferSize(32)
            //basic.pause(100)
            //control.inBackground(() => this.read_serial_background())
        }

        private read_serial_background() {

        }


        //% group="Playlist" subcategory="MP3 Playlist" color=#000080
        //% block="Playlist %mp3 Index %index Ordner %ordner Titel %titel" weight=3
        //% index.min=0 index.max=7 index.defl=0
        //% ordner.min=1 ordner.max=99 ordner.defl=1 titel.min=1 titel.max=255 titel.defl=1
        public setPlaylist(index: number, ordner: number, titel: number) {
            if (index >= 0 && index <= 7 && index < this.playlist.length)
                this.playlist[index] = ordner * 1000 + titel
        }

        //% group="Playlist" subcategory="MP3 Playlist" color=#000080
        //% block="%mp3 Playlist[]" weight=2
        public getPlaylist() {
            return this.playlist
        }




        //% group="Playlist" subcategory="MP3 Playlist" color=#000080
        //% block="%mp3 Display Playlist" weight=3
        public display_playlist() {
            if (q_onInfoHandler) {
                //onMp3DisplayEventHandler(0, 9, 15, control.millis().toString())
                //basic.showNumber(q_playlist2.length)
                for (let zeile = 0; zeile < this.playlist.length; zeile++) {
                    const text = ((zeile === this.play_index) ? "*" : " ")   // 1 Zeichen
                        + zeile.toString()                                  // 1 Zeichen 0..7
                        + ((zeile === this.edit_index) ? "*" : " ")            // 1 Zeichen

                    //if (zeile === q_playlist_index)
                    //    onMp3DisplayEventHandler(zeile, 0, 1, "*")

                    //onMp3DisplayEventHandler(zeile, 1, 1, zeile.toString())
                    // text += (zeile === q_edit_index) ? "*" : " " // 1 Zeichen


                    if (this.playlist[zeile]) {
                        let zahl = this.playlist[zeile].toString()
                        //text += "     ".substr(0, 5 - zahl.length) + zahl // 5 Zeichen
                        //onMp3DisplayEventHandler(zeile, 0, 7, text + "     ".substr(0, 5 - zahl.length) + zahl)
                        // this.onDisplayEventHandler(zeile,  text + "     ".substr(0, 5 - zahl.length) + zahl)

                        //onMp3DisplayEventHandler(zeile, 3, 7, q_playlist2[zeile].toString())
                    } else {
                        //text += "     " // 5 Zeichen
                        //onMp3DisplayEventHandler(zeile, 0, 7, text + "     ")
                        // this.onDisplayEventHandler(zeile, text + "     ")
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


        //% group="Playlist" subcategory="MP3 Playlist" color=#000080
        //% block="%mp3 Display aktualisieren" weight=2
        public display_changed() {
            if (q_lastResponseType > 0) {
                q_lastResponseType = 0
                return true
            } else
                return false
        }



        // ========== group="MP3 Ereignisse" subcategory="MP3 Player" color=#000080

     /*    private onInfoHandler: (text: string) => void
        // 1. Der C-förmige Event-Block (mit ziehbarem Parameter "text" im Block-Kopf!)
        //% group="Playlist" subcategory="MP3 Playlist" color=#000080
        //% blockId=mp3_on_display_info
        //% block="%mp3|wenn Display-Text $text"
        //% draggableParameters="reporter"
        public onDisplayInfo(handler: (text: string) => void): void {
            this.onInfoHandler = handler
        }



        private onDisplayEventHandler: (zeile: number, text: string) => void//


        // 1. Der C-förmige Event-Block (mit ziehbarem Parameter "text" im Block-Kopf!)

        //% group="Playlist" subcategory="MP3 Playlist" color=#000080
        // blockId=mp3_on_display_info
        //% block="Display %mp3| Zeile $zeile Text $text" weight=2
        //% draggableParameters="reporter"
        public onDisplayEvent(handler: (zeile: number, text: string) => void): void {//
            this.onDisplayEventHandler = handler
        }

        // 2. Interne Hilfsmethode in der Klasse, um das Event auszulösen
        //private notifyDisplay(zeile: number, msg: string): void {
        //    if (this.onDisplayEventHandler) {
        //        this.onDisplayEventHandler(zeile, msg)
        //    }
        //}
        private notifyDisplay(zeile: number,msg: string): void {
            if (q_onInfoHandler) {
                q_onInfoHandler(zeile, msg)
            }
        } */



        // 3. Block-Methode der Klasse (%this steht für das Dropdown mit der Variablen "player")
        //% group="Player" subcategory="MP3 Playlist" color=#000080
        //% blockId=mp3_play
        //% block="%mp3 spiele Titel %trackNr"
        public play(trackNr: number): void {
            this.track = trackNr
            // Hier dein Serial-Befehl an den YX5300...
        }

        //% group="Player" subcategory="MP3 Playlist" color=#000080
        //% blockId=mp3_set_volume
        //% block="%mp3 setze Lautstärke auf %vol"
        //% vol.min=0 vol.max=30 vol.defl=15
        public setVolume(vol: number): void {
            this.volume = vol
        }

        //% group="Player" subcategory="MP3 Playlist" color=#000080
        //% blockId=mp3_get_track
        //% block="%mp3 aktueller Titel"
        public getTrack(): number {
            return this.track
        }
    }
    //}


} // mp3_playlist.ts
