const { Server } = require('socket.io')
const jwt = require('jsonwebtoken')
const cookieParser = require('cookie-parser')
const prisma = require('./prisma')

let ioInstance = null

function setupSocket(httpServer) {
    const io = new Server(httpServer, {
        cors: {
            origin: process.env.FRONTEND_URL,
            credentials: true
        }
    })

    io.use((socket, next) => {
        try {
            const rawCookies = socket.handshake.headers.cookie || ''
            
            const req = { headers: { cookie: rawCookies } }
            cookieParser()(req, {}, () => {})
            
            const token = req.cookies?.token

            if (!token) {
                console.log('Cookies recebidos no Socket:', socket.handshake.headers.cookie)
                return next(new Error('Não autenticado'))
            }

            const payload = jwt.verify(token, process.env.JWT_SECRET)
            socket.data.userId = payload.id
            next()
        } catch (error) {
            console.error('Erro na validação do socket:', error.message)
            next(new Error('Token inválido'))
        }
    })

    io.on('connection', (socket) => {
        console.log(`Socket conectado: userId ${socket.data.userId}`)

        socket.on('session:enter', async ({ sessionId }) => {
            try {
                const membership = await prisma.sessionMember.findUnique({
                    where: {
                        sessionId_userId: {
                            sessionId, userId: socket.data.userId
                        }
                    }
                })

                if (!membership) {
                    return socket.emit('error', { message: 'Você não é membro desta sessão' })
                }

                const room = `session-${sessionId}`
                socket.join(room)
                socket.data.currentRoom = room

                socket.to(room).emit('session:member-joined', { userId: socket.data.userId })
                socket.emit('session:entered', { sessionId, role: membership.role })

            } catch (error) {
                console.error(error)
                socket.emit('error', { message: 'Erro ao entrar na sessão' })
            }
        })

        socket.on('disconnect', () => {
            console.log(`Socket desconectado: userId ${socket.data.userId}`)
        })
    })

    ioInstance = io
    return io
}

function getIO() {
    if (!ioInstance) {
        throw new Error('Socket.IO ainda não foi inicializado')
    }

    return ioInstance
}

module.exports = { setupSocket, getIO }