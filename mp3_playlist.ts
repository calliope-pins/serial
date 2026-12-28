namespace serial { // mp3_playlist.ts
    /*
    */

    // color="#0078D7" icon="\uf001" block="MP3 Player"
    //namespace mp3 {

    // 1. Factory-Funktion: Erzeugt das Objekt (wird beim Start als Block "setze player auf ..." genutzt)
    //% group="Playlist" subcategory="MP3 Playlist" color=#000080
    //% blockId=mp3_create
    //% block="MP3 Player an RX %rx TX %tx"
    //% blockSetVariable=player
    export function create(rx: SerialPin, tx: SerialPin): Mp3Player {
        return new Mp3Player(rx, tx)
    }

    // 2. Die Klasse selbst (kostet 0 Bytes in der .hex, solange create() nirgends aufgerufen wird!)
    export class Mp3Player {
        private track: number
        private volume: number
        private playlist: number[]

        constructor(rx: SerialPin, tx: SerialPin) {
            this.track = 1
            this.volume = 15
            this.playlist = null
            serial.redirect(tx, rx, BaudRate.BaudRate9600)
        }

        // 3. Block-Methode der Klasse (%this steht für das Dropdown mit der Variablen "player")
        //% group="Playlist" subcategory="MP3 Playlist" color=#000080
        //% blockId=mp3_play
        //% block="%this|spiele Titel %trackNr"
        public play(trackNr: number): void {
            this.track = trackNr
            // Hier dein Serial-Befehl an den YX5300...
        }

        //% group="Playlist" subcategory="MP3 Playlist" color=#000080
        //% blockId=mp3_set_volume
        //% block="%this|setze Lautstärke auf %vol"
        //% vol.min=0 vol.max=30 vol.defl=15
        public setVolume(vol: number): void {
            this.volume = vol
        }

        //% group="Playlist" subcategory="MP3 Playlist" color=#000080
        //% blockId=mp3_get_track
        //% block="%this|aktueller Titel"
        public getTrack(): number {
            return this.track
        }
    }
    //}


} // mp3_playlist.ts
