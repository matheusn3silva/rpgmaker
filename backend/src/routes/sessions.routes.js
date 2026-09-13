const express = require('express')
const router = express.Router()
const prisma = require('../lib/prisma')
const authMiddleware = require('../middlewares/auth.middleware')
const { generateCode } = require('../lib/sessionCode')
const { getIO } = require('../lib/socket')
const supabase = require('../lib/supabase')
const upload = require('../middlewares/upload.middleware')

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

/* ==========================================================================
   1. ROTAS ESTÁTICAS E DE LISTAGEM GERAL
   ========================================================================== */

router.get('/', authMiddleware, async (req, res) => {
  const userId = req.user.id

  try {
    const memberships = await prisma.sessionMember.findMany({
      where: { userId, session: { status: 'ACTIVE' } },
      include: { session: { select: { id: true, code: true, createdAt: true } } },
      orderBy: { joinedAt: 'desc' }
    })

    return res.json(memberships.map(member => ({
      id: member.session.id,
      code: member.session.code,
      role: member.role,
      joinedAt: member.joinedAt
    })))
  } catch (error) {
    console.error(error)
    return res.status(500).json({ message: 'Erro ao buscar sessões' })
  }
})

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

/* ==========================================================================
   2. ROTAS ESPECÍFICAS DE RECURSOS NESTED (SUB-RECURSOS)
   ========================================================================== */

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

router.patch('/:id/characters/:sessionCharacterId/position', authMiddleware, async (req, res) => {
  const userId = req.user.id
  const sessionId = Number(req.params.id)
  const sessionCharacterId = Number(req.params.sessionCharacterId)
  const { x, y } = req.body

  const isUnpositioning = x === null && y === null

  if (!isUnpositioning && (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0)) {
    return res.status(400).json({ message: 'Posição inválida' })
  }

  try {
    const sessionCharacter = await prisma.sessionCharacter.findFirst({
      where: { id: sessionCharacterId, sessionId },
      include: { character: { select: { userId: true } } }
    })

    if (!sessionCharacter) {
      return res.status(404).json({ message: 'Personagem não encontrado nesta sessão' })
    }

    const isOwner = sessionCharacter.character.userId === userId
    if (!isOwner) {
      const membership = await prisma.sessionMember.findUnique({
        where: { sessionId_userId: { sessionId, userId } }
      })
      if (membership?.role !== 'MESTRE') {
        return res.status(404).json({ message: 'Personagem não encontrado nesta sessão' })
      }
    }

    const updated = await prisma.sessionCharacter.update({
      where: { id: sessionCharacterId },
      data: { positionX: isUnpositioning ? null : x, positionY: isUnpositioning ? null : y }
    })

    getIO().to(`session-${sessionId}`).emit('session:token-moved', {
      sessionCharacterId: updated.id,
      positionX: updated.positionX,
      positionY: updated.positionY
    })

    return res.json(updated)

  } catch (error) {
    console.error(error)
    return res.status(500).json({ message: 'Erro ao mover personagem' })
  }
})

router.get('/:id/characters', authMiddleware, async (req, res) => {
  const userId = req.user.id
  const sessionId = Number(req.params.id)

  try {
    const membership = await prisma.sessionMember.findUnique({
      where: { sessionId_userId: { sessionId, userId } }
    })

    if (!membership) {
      return res.status(404).json({ message: 'Sessão não encontrada' })
    }

    const isMaster = membership.role === 'MESTRE'

    const sessionCharacters = await prisma.sessionCharacter.findMany({
      where: {
        sessionId,
        ...(isMaster ? {} : {
          OR: [
            { visible: true },
            { character: { userId } }
          ]
        })
      },
      include: {
        character: { select: { id: true, name: true, userId: true } }
      }
    })

    return res.json(sessionCharacters.map(sc => ({
      id: sc.id,
      characterId: sc.characterId,
      characterName: sc.character.name,
      ownerId: sc.character.userId,
      positionX: sc.positionX,
      positionY: sc.positionY,
      visible: sc.visible
    })))

  } catch (error) {
    console.error(error)
    return res.status(500).json({ message: 'Erro ao buscar personagens da sessão' })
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
            id: sessionCharacter.id,
            characterId: sessionCharacter.characterId,
            characterName: sessionCharacter.character.name,
            ownerId: userId,
            positionX: null,
            positionY: null,
            visible: true
        })

        return res.status(201).json(sessionCharacter)
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: 'Erro ao adicionar personagme na sessão' })
    }
})

router.delete('/:id/characters/:sessionCharacterId', authMiddleware, async (req, res) => {
    const userId = req.user.id
    const sessionId = Number(req.params.id)
    const sessionCharacterId = Number(req.params.sessionCharacterId)

    try {
        const sessionCharacter = await prisma.sessionCharacter.findFirst({
        where: { id: sessionCharacterId, sessionId },
        include: { character: { select: { userId: true } } }
        })

        if (!sessionCharacter) {
        return res.status(404).json({ message: 'Personagem não encontrado nesta sessão' })
        }

        const isOwner = sessionCharacter.character.userId === userId
        if (!isOwner) {
        const membership = await prisma.sessionMember.findUnique({
            where: { sessionId_userId: { sessionId, userId } }
        })
        if (membership?.role !== 'MESTRE') {
            return res.status(404).json({ message: 'Personagem não encontrado nesta sessão' })
        }
        }

        await prisma.sessionCharacter.delete({ where: { id: sessionCharacterId } })

        getIO().to(`session-${sessionId}`).emit('session:character-removed', { sessionCharacterId })

        return res.json({ message: 'Personagem removido da sessão' })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: 'Erro ao remover personagem da sessão' })
    }
})

router.post('/:id/background', authMiddleware, upload.single('background'), async (req, res) => {
    const userId = req.user.id
    const sessionId = Number(req.params.id)

    const membership = await prisma.sessionMember.findUnique({
        where: { sessionId_userId: { sessionId, userId } }
    })

    if (membership?.role !== 'MESTRE') {
        return res.status(404).json({ message: 'Sessão não encontrada' })
    }

    if (!req.file) {
        return res.status(400).json({ message: 'Nenhuma imagem enviada' })
    }

    const fileExt = req.file.mimetype.split('/')[1]
    const filePath = `sessions/${sessionId}/background.${fileExt}`

    const { error: uploadError } = await supabase.storage
        .from('rpg-assets')
        .upload(filePath, req.file.buffer, { contentType: req.file.mimetype, upsert: true })

    if (uploadError) return res.status(500).json({ message: 'Erro ao enviar imagem' })

    const { data: publicUrlData } = supabase.storage.from('rpg-assets').getPublicUrl(filePath)

    const session = await prisma.session.update({
        where: { id: sessionId },
        data: { backgroundUrl: publicUrlData.publicUrl }
    })

    getIO().to(`session-${sessionId}`).emit('session:background-changed', { backgroundUrl: session.backgroundUrl })

    return res.json({ backgroundUrl: session.backgroundUrl })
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

router.patch('/:id/background-transform', authMiddleware, async (req, res) => {
    const userId = req.user.id
    const sessionId = Number(req.params.id)
    const { x, y, scale } = req.body

    if (typeof x !== 'number' || typeof y !== 'number' || typeof scale !== 'number') {
        return res.status(400).json({ message: 'Dados de transformação inválidos' })
    }

    const membership = await prisma.sessionMember.findUnique({
        where: { sessionId_userId: { sessionId, userId } }
    })

    if (membership?.role !== 'MESTRE') {
        return res.status(404).json({ message: 'Sessão não encontrada' })
    }

    const session = await prisma.session.update({
        where: { id: sessionId },
        data: { backgroundX: x, backgroundY: y, backgroundScale: scale }
    })

    getIO().to(`session-${sessionId}`).emit('session:background-transformed', {
        x: session.backgroundX, y: session.backgroundY, scale: session.backgroundScale
    })

    return res.json({ x: session.backgroundX, y: session.backgroundY, scale: session.backgroundScale })
})

/* ==========================================================================
   3. ROTAS PARAMÉTRICAS GENÉRICAS (Sempre ao final)
   ========================================================================== */

router.get('/:id', authMiddleware, async (req, res) => {
  const userId = req.user.id
  const sessionId = Number(req.params.id)

  if (isNaN(sessionId)) {
    return res.status(400).json({ message: 'ID inválido' })
  }

  try {
    const membership = await prisma.sessionMember.findUnique({
      where: { sessionId_userId: { sessionId, userId } }
    })

    if (!membership) {
      return res.status(404).json({ message: 'Sessão não encontrada' })
    }

    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      select: { id: true, code: true, status: true, backgroundUrl: true, backgroundX: true, backgroundY: true, backgroundScale: true }
    })

    return res.json({ ...session, role: membership.role })
  } catch (error) {
    console.error(error)
    return res.status(500).json({ message: 'Erro ao buscar sessão' })
  }
})

module.exports = router