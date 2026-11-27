const { createApp, nextTick } = Vue;

createApp({
    data() {
        let alumnos = [];

        try {
            const almacenados = JSON.parse(localStorage.getItem("alumnos") || "[]");
            if (Array.isArray(almacenados)) {
                alumnos = almacenados;
            }
        } catch (error) {
            alumnos = [];
        }

        return {
            alumnos,
            nuevo: {
                nombre: ""
            },
            buscar: "",
            mensaje: "",
            alumnoqr: null,
            scanner: null,
            procesando: false
        };
    },
    computed: {
        alumnosfiltrados() {
            const termino = this.buscar.trim().toLowerCase();
            return this.alumnos.filter(alumno =>
                String(alumno.nombre || "").toLowerCase().includes(termino)
            );
        }
    },
    methods: {
        guardar() {
            localStorage.setItem("alumnos", JSON.stringify(this.alumnos));
        },
        agregarAlumno() {
            if (!this.nuevo.nombre.trim()) {
                alert("ingresa el nombre del alumno");
                return;
            }

            this.alumnos.push({
                id: Date.now(),
                nombre: this.nuevo.nombre.trim(),
                atendido: false
            });

            this.nuevo.nombre = "";
            this.guardar();
        },
        marcarAtendido(alumno) {
            if (alumno.atendido) {
                this.mensaje = "este alumno ya fue atendido";
                return;
            }

            alumno.atendido = true;
            this.guardar();
            this.mensaje = alumno.nombre + " ha sido atendido";
        },
        buscarporqr(codigo) {
            const alumno = this.alumnos.find(alumno =>
                String(alumno.id) === String(codigo).trim()
            );

            if (!alumno) {
                this.mensaje = "alumno no encontrado";
                return;
            }

            if (alumno.atendido) {
                this.mensaje = alumno.nombre + " ya fue atendido";
                return;
            }

            this.marcarAtendido(alumno);
        },
        async iniciarscanner() {
            if (this.scanner) return;

            if (typeof Html5Qrcode === "undefined") {
                this.mensaje = "no se pudo cargar el lector de codigos QR";
                return;
            }

            try {
                this.scanner = new Html5Qrcode("reader");
                await this.scanner.start(
                    { facingMode: "environment" },
                    {
                        fps: 10,
                        qrbox: {
                            width: 250,
                            height: 250
                        }
                    },
                    codigo => {
                        if (this.procesando) return;

                        this.procesando = true;
                        this.buscarporqr(codigo);

                        setTimeout(() => {
                            this.procesando = false;
                        }, 2000);
                    }
                );
            } catch (error) {
                this.scanner = null;
                this.mensaje = "no se pudo activar la camara";
            }
        },
        async detenerscanner() {
            if (this.scanner) {
                try {
                    await this.scanner.stop();
                    await this.scanner.clear();
                } catch (error) {}

                this.scanner = null;
            }
        },
        async generarqr(alumno) {
            if (typeof QRCode === "undefined") {
                this.mensaje = "no se pudo cargar el generador de codigos QR";
                return;
            }

            this.alumnoqr = alumno;

            await nextTick();

            const contenedor = document.getElementById("codigoQR");
            if (!contenedor) return;

            contenedor.innerHTML = "";

            new QRCode(contenedor, {
                text: String(alumno.id),
                width: 200,
                height: 200
            });
        }
    },
    mounted() {
        this.guardar();
    },
    beforeUnmount() {
        this.detenerscanner();
    }
}).mount("#app");