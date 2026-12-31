namespace serial // serialmp3.ts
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

    */ {
    export namespace mp3 {

        let mp3: mp3_class = null

        export let ondisplay_eventhandler: (zeile: number, von: number, bis: number, text: string) => void


        // ========== group="Serial MP3 Player YX6300" subcategory="MP3 Player" color=#000080

        //% group="Serial MP3 Player YX6300" subcategory="MP3 Player" color=#000080
        //% block="MP3 Player RX %rx TX %tx" weight=8
        //% rx.defl=SerialPin.C16 tx.defl=SerialPin.C17
        export function connect(rx: SerialPin, tx: SerialPin): void {
            mp3 = new mp3_class(rx, tx)
            mp3.run_command(e_run_command.RESET)
            mp3.run_command(e_run_command.UNMUTE)
            mp3.set_volume(30)
        }

        //% group="Serial MP3 Player YX6300" subcategory="MP3 Player" color=#000080
        //% block="Lautstärke %volume" weight=6
        //% volume.min=0 volume.max=30 volume.defl=20
        export function set_volume(volume: number): void {
            if (mp3) mp3.set_volume(volume)
        }

        export const enum e_status {
            //% block="Ordner"
            folder,
            //% block="Titel"
            track,
            //% block="Lautstärke"
            volume,
            //% block="Abspielstatus (1=Playing)"
            play_status,            // 0 Stopped, 1 Playing, 2 Paused
            //% block="Wiederholen (4=Playlist)"
            repeat_mode,            // 0 einmal, 1 wiederholen, 2 folder, 4 playlist
        }

        //% group="Serial MP3 Player YX6300" subcategory="MP3 Player" color=#000080
        //% block="MP3 %e" weight=4
        export function status(e: e_status): number {
            return mp3 ? mp3.status(e) : 0
        }

        export const enum e_repeat {
            einmal = 0,
            wiederholen = 1,
            //% block="Ordner bis Ende"
            folder = 2,
            //% block="Playlist"
            playlist = 4
        }



        // ========== group="MP3 Kommandos" subcategory="MP3 Player" color=#000080

        //% group="MP3 Kommandos" subcategory="MP3 Player" color=#000080
        //% block="spiele Ordner %ordner Titel %titel || %repeat" weight=8
        //% ordner.min=1 ordner.max=99 ordner.defl=1 titel.min=1 titel.max=255 titel.defl=1
        //% e_mp3_repeat.defl=eMp3Repeat.einmal
        export function play(ordner: number, titel: number, repeat = e_repeat.einmal): void {
            if (mp3) mp3.play(ordner, titel, repeat)
        }

        //% group="MP3 Kommandos" subcategory="MP3 Player" color=#000080
        //% block="MP3 %command" weight=5
        export function run_command(command: e_run_command): void { // sendet seriell an mp3 Modul
            if (mp3) mp3.run_command(command)
        }

        export const enum e_run_command {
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



        // ========== group="Response" subcategory="MP3 Player" color=#000080

        //% group="Response" subcategory="MP3 Player" color=#000080
        //% block="wenn %e" weight=5
        export function has_response(e: e_response) {
            return mp3 ? mp3.has_response(e) : false
        }

        //% group="Response" subcategory="MP3 Player" color=#000080
        //% block="Antwort abholen %e" weight=4
        export function pop_response(e: e_response) {
            return mp3 ? mp3.pop_response(e) : -1
        }



        // ========== group="Playlist" subcategory="MP3 Player" color=#000080

        //% group="Playlist" subcategory="MP3 Player" color=#000080
        //% block="Playlist löschen ab %start_index" weight=9
        //% start_index.min=0 start_index.max=7 start_index.defl=0
        export function playlist_clear(start_index: number) {
            if (mp3) mp3.playlist_clear(start_index)
        }

        //% group="Playlist" subcategory="MP3 Player" color=#000080
        //% block="Playlist %index Ordner %ordner Titel %titel" weight=8
        //% index.min=0 index.max=7 index.defl=0
        //% ordner.min=1 ordner.max=99 ordner.defl=1 titel.min=1 titel.max=255 titel.defl=1
        export function playlist_set(index: number, ordner: number, titel: number) {
            if (mp3) mp3.playlist_set(index, ordner, titel)
        }

        //% group="Playlist" subcategory="MP3 Player" color=#000080
        //% block="Playlist anzeigen || Display von %von bis %bis" weight=6
        //% von.min=0 von.max=15 von.defl=0 
        //% bis.min=0 bis.max=15 bis.defl=7
        export function playlist_display(von?: number, bis?: number) {
            if (mp3) mp3.playlist_display(von, bis)
        }

        //% group="Playlist" subcategory="MP3 Player" color=#000080
        //% block="Playlist bearbeiten Zeichencode %zeichencode || Display von %von bis %bis" weight=4
        //% von.min=0 von.max=15 von.defl=8 
        //% bis.min=0 bis.max=15 bis.defl=15
        export function playlist_edit(zeichencode: number, von?: number, bis?: number) {
            return mp3 ? mp3.playlist_edit(zeichencode, von, bis) : ""
        }

        //% group="Playlist" subcategory="MP3 Player" color=#000080
        //% block="Display" weight=2
        //% draggableParameters=reporter
        export function ondisplay_event(cb: (zeile: number, von: number, bis: number, text: string) => void) {
            ondisplay_eventhandler = cb
        }



        // ========== ENUM e_response

        export const enum e_response {
            // --- keine Response, beim Starten (Taste oder TrackFinished)  ---
            //% block="Titel beginnt"
            PLAY_TRACK = 0x03,

            // --- Automatische Ereignisse (unaufgefordert) ---
            //% block="SD-Karte eingesteckt (0x3A)"
            CardInserted = 0x3A,
            //% block="SD-Karte entfernt (0x3B)"
            CardRemoved = 0x3B,
            //% block="Titel beendet (0x3D)"
            TrackFinished = 0x3D,
            //% block="Player bereit / Reset (0x3F)"
            ModuleReady = 0x3F,
            //% block="Titel nicht gefunden (0x40)"
            TRACK_NOT_FOUND = 0x40,         // Error = 0x40,

            // --- Antworten auf Abfragen (Query) ---
            //% block="Status (0x42)"
            Status = 0x42,
            //% block="Lautstärke (0x43)"
            Volume = 0x43,
            //% block="Equalizer (0x44)"
            Equalizer = 0x44,
            //% block="Anzahl Titel auf SD (0x48)"
            TotalTracks = 0x48,
            //% block="Aktueller Titel (0x4C)"
            CurrentTrack = 0x4C,
            //% block="Anzahl Titel im Ordner (0x4E)"
            FolderTracks = 0x4E,
            //% block="Anzahl Ordner (0x4F)"
            TotalFolders = 0x4F,

            //% block="irgend eine Response"
            RESPONSE = 0
        }


    } // export namespace mp3
} // namespace serial // serialmp3.ts
