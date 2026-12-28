import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import PrimeVue from 'primevue/config'
import { createMemoryHistory } from 'vue-router'
import App from './App.vue'
import { buildRouter } from './router'
import { useExpenses } from './stores/expenses'

beforeAll(() => {
  // jsdom has no matchMedia, which PrimeVue's select asks for.
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia
})

async function open(path: string, userId = 'lena') {
  localStorage.clear()
  const pinia = createPinia()
  setActivePinia(pinia)
  const store = useExpenses()
  store.userId = userId
  const router = buildRouter(createMemoryHistory())
  router.push(path)
  await router.isReady()
  const wrapper = mount(App, { global: { plugins: [pinia, router, PrimeVue] } })
  const click = async (label: string) => {
    await wrapper
      .findAll('main button')
      .find((button) => button.text() === label)!
      .trigger('click')
    await flushPromises()
  }
  return { wrapper, store, router, click }
}

it('shows people only their own expenses', async () => {
  const { wrapper } = await open('/')
  expect(wrapper.text()).toContain('Standing desk')
  expect(wrapper.text()).not.toContain('Team lunch')
})

it('hides an expense from people who are not involved', async () => {
  const { wrapper } = await open('/expenses/E-1002')
  expect(wrapper.text()).toContain('Nothing here')
  expect(wrapper.text()).not.toContain('Team lunch')
})

it('passes an approved expense to the next approver', async () => {
  const { wrapper, store, click } = await open('/expenses/E-1005', 'omar')
  await click('Approve')
  expect(store.find('E-1005')?.status).toBe('pending')
  expect(wrapper.text()).not.toContain('Your decision')

  store.userId = 'priya'
  await flushPromises()
  await click('Approve')
  expect(store.find('E-1005')?.status).toBe('approved')
})

it('asks for a comment before rejecting', async () => {
  const { wrapper, store, click } = await open('/expenses/E-1006', 'omar')
  await click('Reject')
  expect(wrapper.find('[role=alert]').text()).toContain('Add a comment')
  await wrapper.find('#comment').setValue('Not this year')
  await click('Reject')
  expect(store.find('E-1006')?.status).toBe('rejected')
})

it('corrects an expense that was sent back', async () => {
  const { wrapper, store, router } = await open('/expenses/E-1004/edit')
  await wrapper.find('#title').setValue('Taxi from the airport, Hamburg workshop')
  await wrapper.find('form').trigger('submit')
  await flushPromises()
  expect(router.currentRoute.value.path).toBe('/expenses/E-1004')
  expect(store.find('E-1004')).toMatchObject({ status: 'pending', title: 'Taxi from the airport, Hamburg workshop' })
})

it('does not submit an incomplete expense', async () => {
  const { wrapper, store } = await open('/new')
  await wrapper.find('form').trigger('submit')
  expect(wrapper.text()).toContain('Say what the money was for.')
  expect(wrapper.text()).toContain('Enter an amount above zero.')
  expect(store.mine).toHaveLength(4)
})

it('lets only finance change the policy', async () => {
  const { wrapper, store } = await open('/policy')
  expect(wrapper.text()).toContain('Only finance can change these rules.')
  expect(() => store.savePolicy(store.policy)).toThrow('Only finance')

  store.userId = 'priya'
  await flushPromises()
  await wrapper.find('form').trigger('submit')
  await flushPromises()
  expect(wrapper.find('form [role=status]').text()).toBe('Saved.')
})
