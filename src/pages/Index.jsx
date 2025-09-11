import React from 'react'
import Header from '../components/Header';
import Background from '../components/Background';
import Hero from '../components/Hero';


function Index() {
    return (
        <div>
            <div className=''>
                <Header /> {/* Add Nav component */}
                <Background />
                <div className='flex justify-center items-center mt-8'>
                    <Hero />
                </div>
            </div>
        </div>
    )
}

export default Index
