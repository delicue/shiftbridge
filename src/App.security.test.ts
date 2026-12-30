/** @vitest-environment happy-dom */
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createSeedState } from './engine'

const PAYLOADS = ['<script>alert(1)</script>', '<img src=x onerror=alert(1)>', 'javascript:alert(1)']

function assertNoInjection(root: ParentNode) {
  expect(root.querySelector('script')).toBeNull()
  expect(root.querySelector('img[onerror]')).toBeNull()
  expect(root.querySelector('[href^="javascript:"]')).toBeNull()
  expect(root.querySelector('[src^="javascript:"]')).toBeNull()
}

async function mountApp() {
  vi.resetModules()
  const { default: App } = await import('./App.vue')
  return mount(App, { attachTo: document.body })
}

describe('view rendering of hostile input', () => {
  beforeEach(() => {
    localStorage.clear()
    document.body.innerHTML = ''
  })

  it('renders XSS staff names from tampered storage as text', async () => {
    const seed = createSeedState()
    seed.staff = seed.staff.map((person) =>
      person.id === 'c-maria' ? { ...person, name: '<img src=x onerror=alert(1)>' } : person,
    )
    localStorage.setItem('shiftbridge.v1', JSON.stringify(seed))
    const wrapper = await mountApp()
    expect(wrapper.text()).toContain('<img src=x onerror=alert(1)>')
    assertNoInjection(document.body)
    wrapper.unmount()
  })

  it('renders XSS call-out messages and CSV errors as inert text', async () => {
    const wrapper = await mountApp()
    await wrapper.get('nav button:nth-child(2)').trigger('click')
    const textarea = wrapper.get('textarea')
    for (const payload of PAYLOADS) {
      await textarea.setValue(`${payload} can't make Tuesday 7-3`)
      await wrapper.get('form').trigger('submit')
      expect(wrapper.text()).toContain('Could not match a staff name')
      assertNoInjection(document.body)
    }

    const dataButton = wrapper.findAll('nav button').find((button) => button.text() === 'Data')
    await dataButton!.trigger('click')
    await wrapper.get('textarea').setValue(
      'date,start,end,role,staff_name\n2026-12-29,07:00,15:00,RN,<script>alert(1)</script>',
    )
    await wrapper.get('form').trigger('submit')
    expect(wrapper.text()).toContain('<script>alert(1)</script>')
    assertNoInjection(document.body)
    wrapper.unmount()
  })
})
