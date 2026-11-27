import { createRouter, createWebHashHistory } from 'vue-router'

//import the 5 pages components
import UserLogin from '../views/UserLogin.vue'
import AdminDashboard from '../views/AdminDashboard.vue'
import ApplicationDetail from '../views/ApplicationDetail.vue'
import StudentDashboard from '../views/StudentDashboard.vue'
import CompanyDirectory from '../views/CompanyDirectory.vue'

const router = createRouter({
    history: createWebHashHistory(import.meta.env.BASE_URL),
    routes: [
        {
            path: '/',
            name: 'login',
            component: UserLogin
        },
        {
            path: '/application',
            name: 'student-dashboard',
            component: StudentDashboard
        },
        {
            path: '/application/:id',
            name: 'application-detail',
            component: ApplicationDetail 
        },
        {
            path: '/admin/application',
            name: 'admin-dashboard',
            component: AdminDashboard
        },
        {
            path: '/companies',
            name: 'student-company-directory',
            component: CompanyDirectory
        },
        {
            path: '/admin/companies',
            name: 'company-directory',
            component: CompanyDirectory
        },
        {
            path: '/:pathMatch(.*)*',
            redirect: '/' // or create a NotFound.vue component
        }
    ]
})

export default router