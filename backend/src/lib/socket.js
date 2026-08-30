const { Server, Socket } = require('socket.io')
const jwt = require('jsonwebtoken')
const cookieParser = require('cookie-parser')
const prisma = require('./prisma')
const { rollDice } = require('./diceRoller')

let ioInstance = null

const chatHistory = new Map()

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

        /* ENTER AND LEAVE SESSION */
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

            const room = socket.data.currentRoom

            if (room) {
                const stillHasMember = io.sockets.adapter.rooms.has(room)

                if (!stillHasMember) {
                    const sessionId = Number(room.replace('session-', ''))
                    chatHistory.delete(sessionId)
                    console.log(`Histórico de chat limpo para sessão ${sessionId}`)
                }
            }
        })

        /* CHAT SOCKET */
        socket.on('chat:message', ({ sessionId, text }) => {
            if (!socket.data.currentRoom || socket.data.currentRoom !== `session-${sessionId}`) {
                return socket.emit('error', { message: 'Você não está nesta sessão.' })
            }

            if (!text || text.trim().length === 0 || text.length > 500) {
                return socket.emit('error', { message: 'Mensagem inválida' })
            }

            const message = {
                type: 'message',
                userId: socket.data.userId,
                text: text.trim(),
                timestamp: new Date().toISOString()
            }

            pushToHistory(sessionId, message)
            io.to(socket.data.currentRoom).emit('chat:new-message', message)
        })

        socket.on('chat:roll', ({ sessionId, notation }) => {
            if (!socket.data.currentRoom || socket.data.currentRoom !== `session-${sessionId}`) {
                return socket.emit('error', { message: 'Você não está nesta sessão.' })
            }

            const result = rollDice(notation)
            
            if (!result) {
                return socket.emit('error', { message: 'Notação de dado inválida. Use algo como 1d20 ou 2d6+3' })
            }

            const message = {
                type: 'roll',
                userId: socket.data.userId,
                notation,
                timestamp: new Date().toISOString(),
                ...result
            }

            pushToHistory(sessionId, message)
            io.to(socket.data.currentRoom).emit('chat:new-message', message)
        })

    })

    ioInstance = io
    return io
}

function pushToHistory(sessionId, message) {
    if (!chatHistory.has(sessionId)) {
        chatHistory.set(sessionId, [])
    }

    chatHistory.get(sessionId).push(message)
}

function getIO() {
    if (!ioInstance) {
        throw new Error('Socket.IO ainda não foi inicializado')
    }

    return ioInstance
}

module.exports = { setupSocket, getIO }