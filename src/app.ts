import './config'
import {prepare} from "@/domain/prepare";
import {embed} from "@/domain/embed";

// console.log('hello world!'.green.bold);

// prepare();
embed()
    .then(result => {

    })
    .catch(err => {
        console.error('error!'.red.bold);
        console.error(err);
    })
