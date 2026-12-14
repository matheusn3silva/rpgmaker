<template>
  <!--
    Dados 3D girando sobre o mapa (Configurações → Mesa → Dados 3D). Só desenha: não recebe
    toques (o cartão do resultado, por cima, é que fecha). O three.js vem num pedaço à parte,
    baixado quando a Mesa abre, e a tela 3D só é criada na primeira rolagem.
    Sem WebGL no aparelho, avisa (`failed`) e a Mesa volta para os dados desenhados.
  -->
  <canvas ref="canvas" class="pointer-events-none absolute inset-0 z-35 size-full" aria-hidden="true" data-testid="dice3d-canvas" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Die3D } from '@/domain/dice-3d'
import type { DiceScene } from './dice3d/dice-scene'

/** `null` tira os dados; um `key` novo joga os dados de novo. */
const props = defineProps<{ roll: { key: number; dice: Die3D[] } | null }>()
const emit = defineEmits<{ failed: [] }>()

const canvas = ref<HTMLCanvasElement | null>(null)
let module: Promise<typeof import('./dice3d/dice-scene')> | null = null
let scene: DiceScene | null = null
let observer: ResizeObserver | null = null
let gone = false

const load = () => (module ??= import('./dice3d/dice-scene'))

async function sceneReady(): Promise<DiceScene | null> {
  if (scene) return scene
  try {
    const { createDiceScene } = await load()
    if (gone || !canvas.value) return null
    scene ??= createDiceScene(canvas.value)
    if (typeof ResizeObserver === 'function' && !observer) {
      observer = new ResizeObserver(() => scene?.resize())
      observer.observe(canvas.value.parentElement ?? canvas.value)
    }
    return scene
  } catch {
    // Sem WebGL (ou o pedaço do three.js não veio): a Mesa usa os dados desenhados
    if (!gone) emit('failed')
    return null
  }
}

watch(
  () => props.roll?.key ?? null,
  async (key) => {
    if (key === null) return scene?.clear()
    const ready = await sceneReady()
    // Outra rolagem pode ter chegado enquanto o three.js baixava
    if (ready && props.roll?.key === key) ready.roll(props.roll.dice)
  },
)

onMounted(() => {
  // Já baixa o three.js, para a primeira rolagem não esperar
  load().catch(() => {})
})

onBeforeUnmount(() => {
  gone = true
  observer?.disconnect()
  scene?.dispose()
  scene = null
})
</script>
