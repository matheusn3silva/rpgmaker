const { Server, Socket } = require('socket.io')
const jwt = require('jsonwebtoken')
const cookieParser = require('cookie-parser')
const prisma = require('./prisma')
const { rollDice } = require('./diceRoller')

let ioInstance = null

const chatHistory = new Map()
const sessionPresence = new Map()

function setupSocket(httpServer) {
    const io = new Server(httpServer, {
        cors: {
            origin: process.env.FRONTEND_URL,
            credentials: true
        }
    })

    function broadcastPresence(sessionId) {
        const presence = sessionPresence.get(sessionId)
        const list = presence ? Array.from(presence.entries()).map(([userId, v]) => ({ userId, ...v })) : []
        io.to(`session-${sessionId}`).emit('session:presence', list)
    }

    io.use(async (socket, next) => {
        try {
            const rawCookies = socket.handshake.headers.cookie || ''

            const req = { headers: { cookie: rawCookies } }
            cookieParser()(req, {}, () => { })

            const token = req.cookies?.token

            if (!token) {
                console.log('Cookies recebidos no Socket:', socket.handshake.headers.cookie)
                return next(new Error('Não autenticado'))
            }

            const payload = jwt.verify(token, process.env.JWT_SECRET)
            const user = await prisma.user.findUnique({
                where: { id: payload.id },
                select: { name: true }
            })

            socket.data.userId = payload.id
            socket.data.userName = user?.name ?? 'Desconhecido'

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

                if (!sessionPresence.has(sessionId)) sessionPresence.set(sessionId, new Map())
                sessionPresence.get(sessionId).set(socket.data.userId, { userName: socket.data.userName, role: membership.role })
                broadcastPresence(sessionId)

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

            if (socket.data.currentRoom) {
                const sid = Number(socket.data.currentRoom.replace('session-', ''))
                sessionPresence.get(sid)?.delete(socket.data.userId)
                broadcastPresence(sid)
            }
        })

        /* CHAT SOCKET */
        socket.on('chat:message', async ({ sessionId, text }) => {
            if (!socket.data.currentRoom || socket.data.currentRoom !== `session-${sessionId}`) {
                return socket.emit('error', { message: 'Você não está nesta sessão.' })
            }
            if (!text || text.trim().length === 0 || text.length > 500) {
                return socket.emit('error', { message: 'Mensagem inválida' })
            }

            const user = await prisma.user.findUnique({
                where: { id: socket.data.userId },
                select: { name: true }
            })

            const message = {
                type: 'message',
                userId: socket.data.userId,
                userName: user?.name ?? 'Desconhecido',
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
                userName: socket.data.userName,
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