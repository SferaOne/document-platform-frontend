<script setup>
const menu = ref(null)
const actions = shallowRef([])
let trigger = null

function close() {
 if (menu.value?.matches(':popover-open')) menu.value.hidePopover()
}

async function open(button, items) {
 if (trigger === button && menu.value.matches(':popover-open')) {
  close()
  return
 }
 if (trigger !== button) trigger?.setAttribute('aria-expanded', 'false')
 trigger = button
 actions.value = items
 await nextTick()
 if (!button.isConnected || trigger !== button) return

 const popover = menu.value
 const rect = button.getBoundingClientRect()
 if (!popover.matches(':popover-open')) popover.showPopover()
 button.setAttribute('aria-expanded', 'true')
 const edge = 8
 const left = Math.max(edge, Math.min(rect.right - popover.offsetWidth, window.innerWidth - popover.offsetWidth - edge))
 const down = rect.bottom + 5
 const top = down + popover.offsetHeight <= window.innerHeight - edge
  ? down
  : Math.max(edge, rect.top - popover.offsetHeight - 5)
 Object.assign(popover.style, {left:`${left}px`, top:`${top}px`})
 popover.querySelector('button:not(:disabled)')?.focus({preventScroll:true})
}

function onToggle(event) {
 if (event.newState === 'closed') {
  trigger?.setAttribute('aria-expanded', 'false')
  trigger = null
 }
}

function run(action) {
 const button = trigger
 close()
 action.run()
 if (button?.isConnected) button.focus({preventScroll:true})
}

onMounted(()=>{
 window.addEventListener('scroll', close, true)
 window.addEventListener('resize', close)
})
onBeforeUnmount(()=>{
 window.removeEventListener('scroll', close, true)
 window.removeEventListener('resize', close)
})
defineExpose({open})
</script>

<template>
 <div ref="menu" id="canvas-unit-actions" class="canvas-unit-actions" popover="auto" role="group" aria-label="Действия с Unit" @toggle="onToggle">
  <button v-for="action in actions" :key="action.label" type="button" :disabled="action.disabled"
   :class="{'danger':action.danger}" @click="run(action)">{{action.label}}</button>
 </div>
</template>
