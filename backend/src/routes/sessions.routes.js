const express = require('express')
const router = express.Router()
const prisma = require('../lib/prisma')
const authMiddleware = require('../middlewares/auth.middleware')
const { generateCode } = require('../lib/sessionCode')
const { getIO } = require('../lib/socket')

async function generateUniqueCode() {
    let code
    let exists = true

    while (exists) {
        code = generateCode()
        const found = await prisma.session.findUnique({ where: { code }})
        exists = !!found
    }

    return code
}

router.post('/', authMiddleware, async (req, res) => {
    const userId = req.user.id

    try {
        const code = await generateUniqueCode()

        const session = await prisma.session.create({
        data: {
            code,
            members: {
                create: {
                    userId,
                    role: 'MESTRE'
                }
            }
        }})

        return res.status(201).json({ id: session.id, code: session.code })

    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: 'Erro ao criar sessão' })
    }
})

router.post('/join', authMiddleware, async (req, res) => {
    const userId = req.user.id
    const { code } = req.body

    if (!code) {
        return res.status(400).json({ message: 'Código da sessão é obrigatório' })
    }

    try {
        const session = await prisma.session.findUnique({
            where: { code: code.trim().toUpperCase() }
        })

        if (!session) {
            return res.status(404).json({ message: 'Sessão não encontrada' })
        }

        if (session.status !== 'ACTIVE') {
            return res.status(400).json({ message: 'Esta sessão não está mais ativa' })
        }

        const existingMember = await prisma.sessionMember.findUnique({
            where: { 
                sessionId_userId: {
                    sessionId: session.id,
                    userId
                } 
            }
        })

        if (existingMember) {
            return res.json({ id: session.id, code: session.code, role: existingMember.role })
        }

        const member = await prisma.sessionMember.create({
            data: {
                sessionId: session.id,
                userId,
                role: 'JOGADOR'
            }
        })

        return res.status(201).json({ id: session.id, code: session.code, role: member.role })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: 'Erro ao entrar na sessão' })
    }
})

router.delete('/:id/leave', authMiddleware, async (req, res) => {
    const userId = req.user.id
    const sessionId = Number(req.params.id)

    if (isNaN(sessionId)) {
        return res.status(400).json({ message: 'ID inválido' })
    }

    try {
        const membership = await prisma.sessionMember.findUnique({
            where: {
                sessionId_userId: { sessionId, userId }
            }
        })

        if (!membership) {
            return res.status(404).json({ message: 'Você não é membro desta sessão' })
        }

        if (membership.role !== 'MESTRE') {
            await prisma.sessionMember.delete({
                where: { id: membership.id }
            })

            return res.json({ message: 'Você saiu da sessão '})
        }

        const otherMembers = await prisma.sessionMember.findMany({
            where: {
                sessionId,
                userId: { not: userId }
            },
            orderBy: { joinedAt: 'asc' }
        })

        if (otherMembers.length === 0) {
            await prisma.$transaction([
                prisma.sessionMember.delete({ where: { id: membership.id } }),
                prisma.session.update({
                    where: { id: sessionId },
                    data: { status: 'CLOSED' }
                })
            ])
            return res.json({ message: 'Sessão encerrada (você era o único membro)' })
        }

        const newMaster = otherMembers[0]

        await prisma.$transaction([
            prisma.sessionMember.delete({ where: { id: membership.id } }),
            prisma.sessionMember.update({
                where: { id: newMaster.id },
                data: { role: 'MESTRE' }
            })
        ])

        return res.json({ message: 'Você saiu. A função de mestre da sessão foi transferida.'})
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: 'Erro ao sair da sessão' })
    }
})

router.post('/:id/characters', authMiddleware, async (req, res) => {
    const userId = req.user.id
    const sessionId = Number(req.params.id)
    const { characterId } = req.body

    if (isNaN(sessionId) || !characterId) {
        return res.status(400).json({ message: 'Dados inválidos' })
    }

    try {
        const membership = await prisma.sessionMember.findUnique({
            where: {
                sessionId_userId: { sessionId, userId }
            }
        })

        if (!membership) {
            return res.status(404).json({ message: 'Sessão não encontrada' })
        }

        const character = await prisma.character.findFirst({
            where: { id: characterId, userId }
        })

        if (!character) {
            return res.status(404).json({ message: 'Personagem não encontrado' })
        }

        const existing = await prisma.sessionCharacter.findUnique({
            where: {
                sessionId_characterId: {
                    sessionId, characterId
                }
            }
        })

        if (existing) {
            return res.status(409).json({ message: 'Este personagem já está na sessão' })
        }

        const sessionCharacter = await prisma.sessionCharacter.create({
            data: { sessionId, characterId },
            include: {
                character: { select: { name: true } }
            }
        })

        getIO().to(`session-${sessionId}`).emit('session:character-added', {
            sessionCharacterId: sessionCharacter.id,
            characterId: sessionCharacter.characterId,
            characterName: sessionCharacter.character.name,
            addedByUserId: userId
        })

        return res.status(201).json(sessionCharacter)
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: 'Erro ao adicionar personagme na sessão' })
    }
})

router.get('/:sessionId/characters/:sessionCharacterId/sheet', authMiddleware, async (req, res) => {
    const userId = req.user.id
    const sessionId = Number(req.params.sessionId)
    const sessionCharacterId = Number(req.params.sessionCharacterId)

    if (isNaN(sessionId) || isNaN(sessionCharacterId)) {
        return res.status(400).json({ message: 'ID inválidos' })
    }

    try {
        const sessionCharacter = await prisma.sessionCharacter.findFirst({
            where: {
                id: sessionCharacterId,
                sessionId: sessionId
            },
            include: {
                character: {
                    include: {
                        attributes: true,
                        status: true,
                        skills: true,
                        proficiencies: { include: { proficiency: true }}
                    }
                }
            }
        })

        if (!sessionCharacter) {
            return res.status(404).json({ message: 'Personagem não encontrado nesta sessão' })
        }

        const isOwner = sessionCharacter.character.userId === userId

        let isMaster = false
        if (!isOwner) {
            const membership = await prisma.sessionMember.findUnique({
                where: {
                    sessionId_userId: { sessionId, userId }
                }
            })
            isMaster = membership?.role === 'MESTRE'
        }

        if (!isOwner && !isMaster) {
            return res.status(404).json({ message: 'Personagem não encontrado nesta sessão' })
        }

        return res.json(sessionCharacter.character)
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: 'Erro ao buscar ficha' })
    }
})

module.exports = router